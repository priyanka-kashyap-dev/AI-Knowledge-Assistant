import assert from 'node:assert/strict';
import test from 'node:test';

import { runAskPipeline } from '../src/services/askPipeline.js';
import { DecisionProvider } from '../src/services/decision/DecisionProvider.js';
import { LayaProvider } from '../src/services/decision/LayaProvider.js';
import {
  combineConditionDecisions,
  evaluateNumericComparison,
} from '../src/services/decisionCombiner.js';
import { validateDecomposedConditions } from '../src/services/geminiService.js';

test('evaluateNumericComparison performs deterministic numeric checks in JS', () => {
  assert.equal(evaluateNumericComparison(3.7, '>=', 3.5), true);
  assert.equal(evaluateNumericComparison(3.4, '>=', 3.5), false);
  assert.equal(evaluateNumericComparison(45000, '<=', 50000), true);
  assert.equal(evaluateNumericComparison(10, '>', 10), false);
  assert.equal(evaluateNumericComparison(NaN, '>=', 3.5), null);
});

test('combineConditionDecisions handles eligible, not_eligible, needs_more_info, and human_review', () => {
  const numericPass = {
    condition: {
      id: 'c1',
      statement: 'GPA >= 3.5',
      userProvidedInfo: true,
      numericCheck: { userValue: 3.8, operator: '>=', threshold: 3.5 },
    },
    decision: { conditionMet: true, probability: 0.9, policySupportScore: 1.9, confidence: 0.85 },
    chunk: { fileName: 'Scholarship_Rules.pdf', pageNumber: 2 },
  };
  const boolPass = {
    condition: { id: 'c2', statement: 'No existing sports scholarship', userProvidedInfo: true },
    decision: { conditionMet: true, probability: 0.91, policySupportScore: 1.8, confidence: 0.82 },
    chunk: { fileName: 'Scholarship_Rules.pdf', pageNumber: 3 },
  };

  const eligible = combineConditionDecisions([numericPass, boolPass], 0.6);
  assert.equal(eligible.status, 'eligible');

  // Even if probabilistic decision said true, deterministic numeric fail must yield not_eligible
  const numericFail = {
    ...numericPass,
    condition: {
      ...numericPass.condition,
      numericCheck: { userValue: 3.2, operator: '>=', threshold: 3.5 },
    },
  };
  const notEligible = combineConditionDecisions([numericFail, boolPass], 0.6);
  assert.equal(notEligible.status, 'not_eligible');
  assert.equal(notEligible.conditions[0].method, 'deterministic_numeric');
  assert.equal(notEligible.conditions[0].outcome, 'failed');

  // Missing user info yields needs_more_info
  const missingInfo = {
    condition: { id: 'c3', statement: 'Full-time enrollment', userProvidedInfo: false },
    decision: { conditionMet: false, probability: 0.5, policySupportScore: 1.5, confidence: 0.8 },
    chunk: { fileName: 'Scholarship_Rules.pdf', pageNumber: 1 },
  };
  const needsMore = combineConditionDecisions([numericPass, missingInfo], 0.6);
  assert.equal(needsMore.status, 'needs_more_info');

  // Low confidence yields human_review
  const lowConf = {
    ...boolPass,
    decision: { conditionMet: true, probability: 0.55, policySupportScore: 1.0, confidence: 0.35 },
  };
  const review = combineConditionDecisions([numericPass, lowConf], 0.6);
  assert.equal(review.status, 'human_review');
});

test('validateDecomposedConditions enforces schema invariants', () => {
  const valid = validateDecomposedConditions({
    conditions: [
      {
        id: 'cond_1',
        statement: 'Minimum GPA of 3.5',
        searchQuery: 'minimum GPA requirement',
        userProvidedInfo: true,
        userValue: '3.8',
        hasNumericCheck: true,
        numericCheck: { userValue: 3.8, operator: '>=', threshold: 3.5 },
      },
    ],
  });
  assert.equal(valid.length, 1);
  assert.equal(valid[0].numericCheck.threshold, 3.5);

  assert.throws(() => validateDecomposedConditions({ conditions: [] }), /invalid condition count/i);
  assert.throws(() => validateDecomposedConditions({}), /schema validation/i);
});

test('LayaProvider formats /v1/systemone requests and wraps failures cleanly', async () => {
  let capturedUrl = null;
  let capturedBody = null;
  const mockFetch = async (url, opts) => {
    capturedUrl = url;
    capturedBody = JSON.parse(opts.body);
    return {
      ok: true,
      json: async () => ({
        model: 'english',
        answers: {
          question_type: {
            choice: 'multi_condition',
            confidence: 0.91,
            probabilities: { multi_condition: 0.91 },
          },
        },
      }),
    };
  };

  const provider = new LayaProvider({ baseUrl: 'http://127.0.0.1:8000', fetchImpl: mockFetch });
  const res = await provider.classifyQuestionType('Am I eligible with GPA 3.7 and year 2?');
  assert.equal(capturedUrl, 'http://127.0.0.1:8000/v1/systemone');
  assert.equal(capturedBody.model, 'english');
  assert.equal(res.type, 'multi_condition');
  assert.equal(res.confidence, 0.91);

  const failingProvider = new LayaProvider({
    baseUrl: 'http://127.0.0.1:8000',
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });
  await assert.rejects(
    () => failingProvider.classifyQuestionType('test'),
    (err) => err.code === 'DECISION_MODEL_ERROR'
  );
});

test('runAskPipeline blocks bad tokens, short-circuits not_in_knowledge_base, falls back to human_review on System 1 failure, and completes multi_condition flow', async () => {
  const sampleChunks = [
    {
      _id: 'ch1',
      documentId: 'doc1',
      fileName: 'Scholarship_Rules.pdf',
      pageNumber: 2,
      chunkIndex: 0,
      text: 'Merit scholarship applicants must maintain at least a 3.5 GPA.',
      score: 0.92,
    },
    {
      _id: 'ch2',
      documentId: 'doc1',
      fileName: 'Scholarship_Rules.pdf',
      pageNumber: 4,
      chunkIndex: 1,
      text: 'Students receiving an existing sports scholarship are not eligible for the merit award.',
      score: 0.88,
    },
  ];

  const findOrgByToken = async (t) => (t === 'valid-tok' ? { _id: 'orgA', name: 'Org A' } : null);
  const recordUsage = async () => {};

  // 1. Bad token -> 401
  await assert.rejects(
    () => runAskPipeline({ token: 'bad-tok', question: 'Hi' }, { findOrgByToken }),
    (err) => err.statusCode === 401 && err.code === 'INVALID_TOKEN'
  );

  // 2. Empty question -> 400
  await assert.rejects(
    () => runAskPipeline({ token: 'valid-tok', question: '   ' }, { findOrgByToken }),
    (err) => err.statusCode === 400 && err.code === 'EMPTY_QUESTION'
  );

  // 3. Not in knowledge base -> must NOT call Gemini answer generator
  let generateCalled = false;
  class NotFoundProvider extends DecisionProvider {
    get name() {
      return 'mock-laya';
    }
    async classifyQuestionType() {
      return { type: 'direct', confidence: 0.9, probabilities: { direct: 0.9 } };
    }
    async checkKnowledgeContainsAnswer() {
      return { containsAnswer: false, probability: 0.12, confidence: 0.76 };
    }
  }

  const notFoundRes = await runAskPipeline(
    { token: 'valid-tok', question: 'What is the cafeteria menu?' },
    {
      findOrgByToken,
      recordUsage,
      retrieveChunks: async () => sampleChunks,
      decisionProvider: new NotFoundProvider(),
      generateGroundedAnswer: async () => {
        generateCalled = true;
        return 'should not run';
      },
    }
  );
  assert.equal(notFoundRes.status, 'not_in_knowledge_base');
  assert.equal(generateCalled, false);
  assert.deepEqual(notFoundRes.sources, []);

  // 4. Decision model failure -> must return human_review and never let LLM decide
  class BrokenProvider extends DecisionProvider {
    get name() {
      return 'mock-laya';
    }
    async classifyQuestionType() {
      throw new Error('Laya unreachable');
    }
  }

  const brokenRes = await runAskPipeline(
    { token: 'valid-tok', question: 'Am I eligible?' },
    {
      findOrgByToken,
      recordUsage,
      retrieveChunks: async () => sampleChunks,
      decisionProvider: new BrokenProvider(),
      generateGroundedAnswer: async () => {
        generateCalled = true;
        return 'should not run';
      },
    }
  );
  assert.equal(brokenRes.status, 'human_review');
  assert.equal(generateCalled, false);

  // 5. Full multi_condition pipeline with parallel evaluateCondition calls
  class MultiConditionProvider extends DecisionProvider {
    get name() {
      return 'mock-laya';
    }
    async classifyQuestionType() {
      return { type: 'multi_condition', confidence: 0.93, probabilities: { multi_condition: 0.93 } };
    }
    async checkKnowledgeContainsAnswer() {
      return { containsAnswer: true, probability: 0.95, confidence: 0.9 };
    }
    async evaluateCondition(cond) {
      if (cond.id === 'c1') {
        return { conditionMet: true, probability: 0.92, policySupportScore: 1.9, confidence: 0.88 };
      }
      return { conditionMet: false, probability: 0.1, policySupportScore: 1.85, confidence: 0.86 };
    }
  }

  const multiRes = await runAskPipeline(
    {
      token: 'valid-tok',
      question: 'I have a 3.7 GPA and an existing sports scholarship. Am I eligible?',
    },
    {
      findOrgByToken,
      recordUsage,
      retrieveChunks: async () => sampleChunks,
      matchConditionChunks: async () => [sampleChunks[0], sampleChunks[1]],
      decisionProvider: new MultiConditionProvider(),
      decomposeConditions: async () => [
        {
          id: 'c1',
          statement: 'Minimum GPA of 3.5 required',
          searchQuery: 'minimum GPA requirement',
          userProvidedInfo: true,
          userValue: '3.7',
          numericCheck: { userValue: 3.7, operator: '>=', threshold: 3.5 },
        },
        {
          id: 'c2',
          statement: 'Must not hold an existing sports scholarship',
          searchQuery: 'sports scholarship restriction',
          userProvidedInfo: true,
          userValue: 'Has existing sports scholarship',
          numericCheck: null,
        },
      ],
      generateGroundedAnswer: async ({ combinedResult }) =>
        `Status is ${combinedResult.status} based on Scholarship_Rules.pdf — Page 2 and Page 4.`,
    }
  );

  assert.equal(multiRes.status, 'not_eligible');
  assert.match(multiRes.answer, /not_eligible/);
  assert.deepEqual(multiRes.sources, [
    { file: 'Scholarship_Rules.pdf', page: 2 },
    { file: 'Scholarship_Rules.pdf', page: 4 },
  ]);
  assert.ok(multiRes.decisions.some((d) => d.step === 'question_type' && d.label === 'multi_condition'));
  assert.ok(multiRes.decisions.some((d) => d.step === 'combine_decisions' && d.status === 'not_eligible'));
});
