import { env } from '../config/env.js';

/**
 * Evaluate a numeric comparison deterministically in plain JavaScript.
 * Never delegate numeric comparisons to an LLM or probabilistic model.
 */
export function evaluateNumericComparison(userValue, operator, threshold) {
  if (typeof userValue !== 'number' || typeof threshold !== 'number') {
    return null;
  }
  if (!Number.isFinite(userValue) || !Number.isFinite(threshold)) {
    return null;
  }

  switch (operator) {
    case '>=':
      return userValue >= threshold;
    case '<=':
      return userValue <= threshold;
    case '>':
      return userValue > threshold;
    case '<':
      return userValue < threshold;
    case '==':
    case '===':
      return userValue === threshold;
    case '!=':
    case '!==':
      return userValue !== threshold;
    default:
      return null;
  }
}

/**
 * Combine per-condition System 1 decisions and deterministic numeric checks
 * into a final structured status:
 *   'eligible' | 'not_eligible' | 'needs_more_info' | 'human_review'
 *
 * @param {Array<object>} conditionEvaluations
 * @param {number} confidenceThreshold
 */
export function combineConditionDecisions(
  conditionEvaluations,
  confidenceThreshold = env.layaConfidenceThreshold
) {
  if (!Array.isArray(conditionEvaluations) || conditionEvaluations.length === 0) {
    return {
      status: 'human_review',
      reason: 'No evaluable conditions were extracted.',
      conditions: [],
    };
  }

  let anyLowConfidence = false;
  let anyFailed = false;
  let anyNeedsMoreInfo = false;

  const normalizedConditions = conditionEvaluations.map((item) => {
    const { condition, decision, chunk } = item;

    if (!condition.userProvidedInfo) {
      anyNeedsMoreInfo = true;
      return {
        id: condition.id,
        statement: condition.statement,
        outcome: 'needs_more_info',
        method: 'missing_applicant_fact',
        policySupportScore: decision?.policySupportScore ?? null,
        confidence: decision?.confidence ?? null,
        source: chunk ? { file: chunk.fileName, page: chunk.pageNumber } : null,
      };
    }

    // Deterministic numeric comparison takes precedence over probabilistic boolean
    const numeric = condition.numericCheck;
    if (
      numeric &&
      typeof numeric.userValue === 'number' &&
      typeof numeric.threshold === 'number' &&
      numeric.operator
    ) {
      const numericPassed = evaluateNumericComparison(
        numeric.userValue,
        numeric.operator,
        numeric.threshold
      );

      if (numericPassed !== null) {
        if (!numericPassed) {
          anyFailed = true;
        }
        return {
          id: condition.id,
          statement: condition.statement,
          outcome: numericPassed ? 'passed' : 'failed',
          method: 'deterministic_numeric',
          numericCheck: {
            userValue: numeric.userValue,
            operator: numeric.operator,
            threshold: numeric.threshold,
            passed: numericPassed,
          },
          policySupportScore: decision?.policySupportScore ?? null,
          confidence: decision?.confidence ?? 1,
          source: chunk ? { file: chunk.fileName, page: chunk.pageNumber } : null,
        };
      }
    }

    const confidence = typeof decision?.confidence === 'number' ? decision.confidence : 0;
    const isLowConfidence = confidence < confidenceThreshold;
    if (isLowConfidence) {
      anyLowConfidence = true;
    }

    const passed = Boolean(decision?.conditionMet);
    if (!passed && !isLowConfidence) {
      anyFailed = true;
    }

    return {
      id: condition.id,
      statement: condition.statement,
      outcome: isLowConfidence ? 'low_confidence' : passed ? 'passed' : 'failed',
      method: 'system1_noul_and_score',
      probability: decision?.probability ?? null,
      policySupportScore: decision?.policySupportScore ?? null,
      confidence,
      source: chunk ? { file: chunk.fileName, page: chunk.pageNumber } : null,
    };
  });

  let status = 'eligible';
  let reason = 'All policy conditions are satisfied.';

  if (anyLowConfidence) {
    status = 'human_review';
    reason = `One or more System 1 decisions fell below confidence threshold (${confidenceThreshold}).`;
  } else if (anyFailed) {
    status = 'not_eligible';
    reason = 'One or more required policy conditions were not met.';
  } else if (anyNeedsMoreInfo) {
    status = 'needs_more_info';
    reason = 'Additional information from the visitor is required to evaluate all conditions.';
  }

  return {
    status,
    reason,
    conditions: normalizedConditions,
  };
}
