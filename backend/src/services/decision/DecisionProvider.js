/**
 * Abstract System 1 DecisionProvider interface.
 * Any System 1 provider (Laya, TypeSafe Jev, etc.) must implement these methods
 * so the /api/ask pipeline remains decoupled from a specific vendor SDK.
 */
export class DecisionProvider {
  get name() {
    throw new Error('DecisionProvider.name must be implemented');
  }

  /**
   * Classify question into one of:
   * 'direct' | 'policy' | 'procedural' | 'multi_condition' | 'comparison'
   */
  async classifyQuestionType(_question) {
    throw new Error('classifyQuestionType() must be implemented');
  }

  /**
   * Boolean check: does a single ~200-word chunk contain information to answer the question?
   */
  async checkKnowledgeContainsAnswer(_question, _chunkText) {
    throw new Error('checkKnowledgeContainsAnswer() must be implemented');
  }

  /**
   * Evaluate a single atomic condition against a single ~200-word policy chunk.
   * Returns Boolean (noul) satisfaction probability + ordinal Score for policy support strength.
   */
  async evaluateCondition(_condition, _chunkText) {
    throw new Error('evaluateCondition() must be implemented');
  }
}
