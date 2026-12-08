import { env } from '../../config/env.js';
import { AppError } from '../../utils/errors.js';
import { DecisionProvider } from './DecisionProvider.js';

const LAYA_TIMEOUT_MS = 15000;

/**
 * Trim text safely to a word budget so Laya English's 512-token context window is never exceeded.
 */
function trimToWordBudget(text, maxWords = 230) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length <= maxWords) return words.join(' ');
  return words.slice(0, maxWords).join(' ');
}

/**
 * Self-hosted Laya System 1 provider calling POST /v1/systemone via fetch.
 */
export class LayaProvider extends DecisionProvider {
  constructor({ baseUrl = env.layaBaseUrl, fetchImpl = fetch, timeoutMs = LAYA_TIMEOUT_MS } = {}) {
    super();
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.fetchImpl = fetchImpl;
    this.timeoutMs = timeoutMs;
  }

  get name() {
    return 'laya-systemone';
  }

  async callSystemOne(state, questions) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await this.fetchImpl(`${this.baseUrl}/v1/systemone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'english',
          state,
          questions,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const bodyText = await response.text().catch(() => '');
        throw new AppError(
          `Laya decision service returned HTTP ${response.status}: ${bodyText || response.statusText}`,
          502,
          'DECISION_MODEL_ERROR'
        );
      }

      const data = await response.json();
      if (!data || typeof data !== 'object' || !data.answers) {
        throw new AppError(
          'Laya decision service returned an invalid response payload.',
          502,
          'DECISION_MODEL_ERROR'
        );
      }
      return data;
    } catch (err) {
      if (err instanceof AppError) throw err;
      const reason = err?.name === 'AbortError' ? 'timed out' : err?.message || 'unreachable';
      throw new AppError(
        `Decision model unavailable (${reason}).`,
        502,
        'DECISION_MODEL_ERROR'
      );
    } finally {
      clearTimeout(timer);
    }
  }

  async classifyQuestionType(question) {
    const data = await this.callSystemOne(
      { question: trimToWordBudget(question, 120) },
      {
        question_type: {
          type: 'choice',
          instructions: 'Classify the user question into the most appropriate category.',
          criteria: {
            direct: 'Simple factual lookup asking for a single date, number, contact, or definition',
            policy: 'Asks about a general rule, eligibility policy, or guideline without listing personal stats',
            procedural: 'Asks how to apply, submit, appeal, or follow step-by-step instructions',
            multi_condition:
              'Provides multiple personal facts, numbers, or criteria and asks if they qualify or are eligible',
            comparison: 'Asks to compare two or more programs, plans, tiers, or options',
          },
        },
      }
    );

    const ans = data.answers?.question_type;
    if (!ans?.choice) {
      throw new AppError('Laya failed to return question_type choice.', 502, 'DECISION_MODEL_ERROR');
    }

    return {
      type: ans.choice,
      confidence: typeof ans.confidence === 'number' ? ans.confidence : 0,
      probabilities: ans.probabilities || {},
      raw: ans,
    };
  }

  async checkKnowledgeContainsAnswer(question, chunkText) {
    const data = await this.callSystemOne(
      {
        question: trimToWordBudget(question, 80),
        excerpt: trimToWordBudget(chunkText, 220),
      },
      {
        contains_answer: {
          type: 'noul',
          instructions:
            'Can the user question be answered or evaluated using the rules and facts in the excerpt?',
        },
      }
    );

    const ans = data.answers?.contains_answer;
    if (typeof ans?.noul !== 'number') {
      throw new AppError('Laya failed to return contains_answer noul.', 502, 'DECISION_MODEL_ERROR');
    }

    return {
      containsAnswer: ans.noul >= 0.5,
      probability: ans.noul,
      confidence: typeof ans.confidence === 'number' ? ans.confidence : Math.abs(ans.noul - 0.5) * 2,
      raw: ans,
    };
  }

  async evaluateCondition(condition, chunkText) {
    const userDetail = condition.userValue
      ? String(condition.userValue)
      : 'Not provided by applicant';

    // Run Boolean satisfaction check and Score policy-support check in parallel,
    // keeping each Laya call focused and well below the 512-token limit.
    const [metData, scoreData] = await Promise.all([
      this.callSystemOne(
        {
          requirement: trimToWordBudget(condition.statement, 80),
          applicant: trimToWordBudget(userDetail, 60),
        },
        {
          condition_met: {
            type: 'noul',
            instructions: 'Does the applicant satisfy this requirement?',
          },
        }
      ),
      this.callSystemOne(
        {
          requirement: trimToWordBudget(condition.statement, 80),
          policy_excerpt: trimToWordBudget(chunkText, 220),
        },
        {
          policy_support: {
            type: 'score',
            instructions:
              'How strongly does the policy excerpt state or support this requirement?',
            criteria: [
              'No support or contradicted by policy',
              'Partial or ambiguous policy support',
              'Strong explicit policy support',
            ],
          },
        }
      ),
    ]);

    const metAns = metData.answers?.condition_met;
    const scoreAns = scoreData.answers?.policy_support;
    if (typeof metAns?.noul !== 'number' || typeof scoreAns?.score !== 'number') {
      throw new AppError('Laya failed to evaluate condition decisions.', 502, 'DECISION_MODEL_ERROR');
    }

    const metConf =
      typeof metAns.confidence === 'number' ? metAns.confidence : Math.abs(metAns.noul - 0.5) * 2;
    const scoreConf = typeof scoreAns.confidence === 'number' ? scoreAns.confidence : metConf;

    return {
      conditionMet: metAns.noul >= 0.5,
      probability: metAns.noul,
      policySupportScore: scoreAns.score,
      policySupportLegend: scoreAns.legend || [],
      policySupportConfidence: scoreConf,
      confidence: metConf,
      raw: { condition_met: metAns, policy_support: scoreAns },
    };
  }
}
