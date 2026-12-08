import { env, LIMITS } from '../config/env.js';
import { Organization } from '../models/Organization.js';
import { AppError } from '../utils/errors.js';
import { LayaProvider } from './decision/LayaProvider.js';
import { combineConditionDecisions } from './decisionCombiner.js';
import { decomposeConditions, generateGroundedAnswer } from './geminiService.js';
import { matchBestChunksForQueries, retrieveRelevantChunks } from './retrievalService.js';

/**
 * Deduplicate source references preserving order of relevance.
 */
export function deduplicateSources(chunks) {
  const seen = new Set();
  const sources = [];
  for (const chunk of chunks) {
    if (!chunk) continue;
    const key = `${chunk.fileName}::${chunk.pageNumber}`;
    if (!seen.has(key)) {
      seen.add(key);
      sources.push({ file: chunk.fileName, page: chunk.pageNumber });
    }
  }
  return sources;
}

/**
 * Merge initial retrieved chunks and per-condition matched chunks without duplicates.
 */
function mergeUniqueChunks(initialChunks, extraChunks) {
  const seen = new Set();
  const merged = [];
  for (const chunk of [...initialChunks, ...extraChunks]) {
    if (!chunk) continue;
    const key = `${chunk.fileName}:${chunk.pageNumber}:${chunk.chunkIndex}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(chunk);
    }
  }
  return merged;
}

async function defaultRecordUsage(orgId, outcomeField) {
  const inc = { 'usage.questionsAsked': 1 };
  if (outcomeField) {
    inc[`usage.${outcomeField}`] = 1;
  }
  await Organization.updateOne({ _id: orgId }, { $inc: inc });
}

/**
 * Execute the full 9-step /api/ask question & decision pipeline.
 * Supports dependency injection for deterministic automated testing.
 */
export async function runAskPipeline(
  { token, question },
  deps = {}
) {
  const cleanToken = String(token || '').trim();
  const cleanQuestion = String(question || '').trim();

  if (!cleanToken) {
    throw new AppError('Assistant token is required.', 400, 'INVALID_TOKEN');
  }
  if (!cleanQuestion) {
    throw new AppError('Question cannot be empty.', 400, 'EMPTY_QUESTION');
  }
  if (cleanQuestion.length > 2000) {
    throw new AppError('Question is too long (maximum 2000 characters).', 400, 'QUESTION_TOO_LONG');
  }

  const findOrgByToken =
    deps.findOrgByToken ||
    ((t) => Organization.findOne({ assistantToken: t }).select('_id name').lean());
  const recordUsage = deps.recordUsage || defaultRecordUsage;
  const retrieveChunks = deps.retrieveChunks || retrieveRelevantChunks;
  const matchConditionChunks = deps.matchConditionChunks || matchBestChunksForQueries;
  const decisionProvider = deps.decisionProvider || new LayaProvider();
  const decomposeFn = deps.decomposeConditions || decomposeConditions;
  const generateAnswerFn = deps.generateGroundedAnswer || generateGroundedAnswer;
  const confidenceThreshold =
    typeof deps.confidenceThreshold === 'number'
      ? deps.confidenceThreshold
      : env.layaConfidenceThreshold;

  // 1. Validate assistant token server-side and derive orgId
  const org = await findOrgByToken(cleanToken);
  if (!org?._id) {
    throw new AppError('Invalid or expired assistant token.', 401, 'INVALID_TOKEN');
  }
  const orgId = org._id;

  // 2. Retrieve top chunks strictly filtered by orgId BEFORE similarity ranking
  const topChunks = await retrieveChunks(orgId, cleanQuestion, LIMITS.TOP_K_CHUNKS);
  const decisions = [];

  if (!topChunks || topChunks.length === 0) {
    await recordUsage(orgId, 'unableToAnswer');
    return {
      answer: "I couldn't find any relevant information in this organization's knowledge base.",
      sources: [],
      decisions: [
        {
          step: 'retrieval',
          provider: 'vector-search',
          outcome: 'empty_knowledge_base',
          detail: 'No documents are indexed for this organization.',
        },
      ],
      status: 'not_in_knowledge_base',
    };
  }

  // 3. System 1 Choice: classify question type
  let questionTypeResult;
  try {
    questionTypeResult = await decisionProvider.classifyQuestionType(cleanQuestion);
  } catch (err) {
    await recordUsage(orgId, 'humanReview');
    return {
      answer:
        'The automated decision model is currently unavailable, so this question has been flagged for human review.',
      sources: deduplicateSources(topChunks),
      decisions: [
        {
          step: 'question_type',
          provider: decisionProvider.name,
          type: 'choice',
          error: err.message,
          outcome: 'human_review',
        },
      ],
      status: 'human_review',
    };
  }

  decisions.push({
    step: 'question_type',
    provider: decisionProvider.name,
    type: 'choice',
    label: questionTypeResult.type,
    confidence: Number(questionTypeResult.confidence.toFixed(4)),
    probabilities: questionTypeResult.probabilities,
  });

  // 4. System 1 Boolean (noul): check top chunks (1 chunk per call to stay inside 512 tokens)
  const chunksToCheck = topChunks.slice(0, 3);
  let checkResults;
  try {
    checkResults = await Promise.all(
      chunksToCheck.map((chunk) =>
        decisionProvider.checkKnowledgeContainsAnswer(cleanQuestion, chunk.text)
      )
    );
  } catch (err) {
    await recordUsage(orgId, 'humanReview');
    decisions.push({
      step: 'contains_answer',
      provider: decisionProvider.name,
      type: 'noul',
      error: err.message,
      outcome: 'human_review',
    });
    return {
      answer:
        'The automated decision model failed while checking knowledge grounding, so this request requires human review.',
      sources: deduplicateSources(topChunks),
      decisions,
      status: 'human_review',
    };
  }

  let bestIdx = 0;
  for (let i = 1; i < checkResults.length; i += 1) {
    if (checkResults[i].probability > checkResults[bestIdx].probability) {
      bestIdx = i;
    }
  }
  const bestCheck = checkResults[bestIdx];
  const bestCheckChunk = chunksToCheck[bestIdx];

  decisions.push({
    step: 'contains_answer',
    provider: decisionProvider.name,
    type: 'noul',
    containsAnswer: bestCheck.containsAnswer,
    probability: Number(bestCheck.probability.toFixed(4)),
    confidence: Number(bestCheck.confidence.toFixed(4)),
    matchedSource: { file: bestCheckChunk.fileName, page: bestCheckChunk.pageNumber },
  });

  if (!bestCheck.containsAnswer) {
    await recordUsage(orgId, 'unableToAnswer');
    return {
      answer:
        "I couldn't find information in the organization's knowledge base to answer this question.",
      sources: [],
      decisions,
      status: 'not_in_knowledge_base',
    };
  }

  let combinedResult = null;
  let usedChunks = topChunks;

  // 5-7. Multi-condition path: Gemini decompose -> parallel System 1 evaluations -> JS combiner
  if (questionTypeResult.type === 'multi_condition') {
    const conditions = await decomposeFn(cleanQuestion, topChunks);
    decisions.push({
      step: 'decompose_conditions',
      provider: env.geminiModel,
      conditionCount: conditions.length,
      conditions: conditions.map((c) => ({
        id: c.id,
        statement: c.statement,
        userProvidedInfo: c.userProvidedInfo,
        numericCheck: c.numericCheck,
      })),
    });

    const perConditionChunks = await matchConditionChunks(
      orgId,
      conditions.map((c) => c.searchQuery)
    );

    const resolvedChunks = perConditionChunks.map((chunk, i) => chunk || topChunks[i % topChunks.length]);
    usedChunks = mergeUniqueChunks(topChunks, resolvedChunks);

    let conditionDecisions;
    try {
      conditionDecisions = await Promise.all(
        conditions.map((cond, i) =>
          decisionProvider.evaluateCondition(cond, resolvedChunks[i].text)
        )
      );
    } catch (err) {
      await recordUsage(orgId, 'humanReview');
      decisions.push({
        step: 'evaluate_conditions',
        provider: decisionProvider.name,
        error: err.message,
        outcome: 'human_review',
      });
      return {
        answer:
          'The automated decision model failed while evaluating individual policy conditions, so this request requires human review.',
        sources: deduplicateSources(usedChunks),
        decisions,
        status: 'human_review',
      };
    }

    const evaluations = conditions.map((condition, i) => ({
      condition,
      decision: conditionDecisions[i],
      chunk: resolvedChunks[i],
    }));

    combinedResult = combineConditionDecisions(evaluations, confidenceThreshold);
    decisions.push({
      step: 'combine_decisions',
      provider: 'application-logic',
      status: combinedResult.status,
      reason: combinedResult.reason,
      conditions: combinedResult.conditions,
    });
  } else if (bestCheck.confidence < confidenceThreshold) {
    combinedResult = {
      status: 'human_review',
      reason: `Knowledge grounding confidence (${bestCheck.confidence.toFixed(2)}) is below threshold (${confidenceThreshold}).`,
      conditions: [],
    };
    decisions.push({
      step: 'confidence_gate',
      provider: 'application-logic',
      status: 'human_review',
      reason: combinedResult.reason,
    });
  }

  // 8. Gemini writes grounded natural-language answer using ONLY chunks + combinedResult
  const answer = await generateAnswerFn({
    question: cleanQuestion,
    questionType: questionTypeResult.type,
    chunks: usedChunks,
    combinedResult,
  });

  const finalStatus = combinedResult ? combinedResult.status : 'answered';
  const usageOutcome = finalStatus === 'human_review' ? 'humanReview' : 'answered';
  await recordUsage(orgId, usageOutcome);

  // 9. Return structured response with sources & decision trace
  return {
    answer,
    sources: deduplicateSources(usedChunks),
    decisions,
    status: finalStatus,
  };
}
