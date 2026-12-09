export class DecisionProvider {
  get name() {
    throw new Error('DecisionProvider.name must be implemented');
  }

  async classifyQuestionType(_question) {
    throw new Error('classifyQuestionType() must be implemented');
  }

  async checkKnowledgeContainsAnswer(_question, _chunkText) {
    throw new Error('checkKnowledgeContainsAnswer() must be implemented');
  }

  async evaluateCondition(_condition, _chunkText) {
    throw new Error('evaluateCondition() must be implemented');
  }
}
