import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';

import { Chunk } from '../src/models/Chunk.js';
import { Document } from '../src/models/Document.js';
import { Organization } from '../src/models/Organization.js';
import documentRoutes from '../src/routes/documentRoutes.js';
import { runAskPipeline } from '../src/services/askPipeline.js';
import { DecisionProvider } from '../src/services/decision/DecisionProvider.js';
import { retrieveRelevantChunks } from '../src/services/retrievalService.js';

test('Tenant isolation: retrieval scopes Chunk.find strictly by orgId before ranking', async () => {
  const originalFind = Chunk.find;
  const capturedFilters = [];

  Chunk.find = (filter) => {
    capturedFilters.push(filter);
    return {
      select() {
        return {
          lean: async () => [],
        };
      },
    };
  };

  try {
    await retrieveRelevantChunks('org_alpha_123', 'What is the tuition policy?', 5);
    await retrieveRelevantChunks('org_beta_456', 'What is the telehealth copay?', 5);

    assert.equal(capturedFilters.length, 2);
    assert.deepEqual(capturedFilters[0], { orgId: 'org_alpha_123' });
    assert.deepEqual(capturedFilters[1], { orgId: 'org_beta_456' });
  } finally {
    Chunk.find = originalFind;
  }
});

test('Tenant isolation: /api/ask uses only the token owner orgId and never leaks other org data', async () => {
  const orgAChunks = [
    {
      _id: 'a1',
      documentId: 'docA',
      fileName: 'Northstar_Scholarship_Rules.pdf',
      pageNumber: 1,
      chunkIndex: 0,
      text: 'Merit Scholarship requires minimum GPA 3.5 and awards 5000 USD.',
      score: 0.91,
    },
  ];
  const orgBChunks = [
    {
      _id: 'b1',
      documentId: 'docB',
      fileName: 'Crestview_Clinic_Hours_and_Telehealth.pdf',
      pageNumber: 1,
      chunkIndex: 0,
      text: 'Telehealth Video Visits have a flat copay of 20 USD.',
      score: 0.93,
    },
  ];

  const tokenToOrg = {
    tok_org_a: { _id: 'orgA', name: 'Northstar University' },
    tok_org_b: { _id: 'orgB', name: 'Crestview Health Clinic' },
  };

  class IsolationMockProvider extends DecisionProvider {
    get name() {
      return 'mock-laya';
    }
    async classifyQuestionType() {
      return { type: 'direct', confidence: 0.9, probabilities: { direct: 0.9 } };
    }
    async checkKnowledgeContainsAnswer(question, chunkText) {
      const q = question.toLowerCase();
      const c = chunkText.toLowerCase();
      const match =
        (q.includes('telehealth') && c.includes('telehealth')) ||
        (q.includes('scholarship') && c.includes('scholarship'));
      return { containsAnswer: match, probability: match ? 0.92 : 0.04, confidence: 0.9 };
    }
  }

  const retrieveByOrg = async (orgId) => (orgId === 'orgA' ? orgAChunks : orgBChunks);

  // Org A asks about Org B's telehealth copay -> MUST return not_in_knowledge_base
  const crossAskA = await runAskPipeline(
    { token: 'tok_org_a', question: 'What is the telehealth copay?' },
    {
      findOrgByToken: async (t) => tokenToOrg[t] || null,
      recordUsage: async () => {},
      retrieveChunks: retrieveByOrg,
      decisionProvider: new IsolationMockProvider(),
      generateGroundedAnswer: async () => {
        throw new Error('Should never generate answer for cross-tenant query');
      },
    }
  );
  assert.equal(crossAskA.status, 'not_in_knowledge_base');
  assert.deepEqual(crossAskA.sources, []);

  // Org B asks the exact same question -> MUST answer from Org B's PDF
  const ownAskB = await runAskPipeline(
    { token: 'tok_org_b', question: 'What is the telehealth copay?' },
    {
      findOrgByToken: async (t) => tokenToOrg[t] || null,
      recordUsage: async () => {},
      retrieveChunks: retrieveByOrg,
      decisionProvider: new IsolationMockProvider(),
      generateGroundedAnswer: async ({ chunks }) =>
        `Telehealth copay is 20 USD (${chunks[0].fileName} — Page ${chunks[0].pageNumber}).`,
    }
  );
  assert.equal(ownAskB.status, 'answered');
  assert.deepEqual(ownAskB.sources, [
    { file: 'Crestview_Clinic_Hours_and_Telehealth.pdf', page: 1 },
  ]);
});

test('Tenant isolation: DELETE /api/documents/:id scopes deletion by JWT orgId', async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';
  const orgAToken = jwt.sign({ orgId: 'orgA_id' }, process.env.JWT_SECRET);

  const originalOrgFindById = Organization.findById;
  const originalDocFindOneAndDelete = Document.findOneAndDelete;
  const originalChunkDeleteMany = Chunk.deleteMany;

  let capturedDeleteFilter = null;
  let chunkDeleteCalled = false;

  Organization.findById = () => ({
    select: async () => ({ _id: 'orgA_id', name: 'Org A', email: 'a@example.com' }),
  });
  Document.findOneAndDelete = async (filter) => {
    capturedDeleteFilter = filter;
    // Simulate Org B's document not matching orgId = orgA_id
    return null;
  };
  Chunk.deleteMany = async () => {
    chunkDeleteCalled = true;
  };

  try {
    // Extract the DELETE /:id handler layer from documentRoutes
    const deleteLayer = documentRoutes.stack.find(
      (layer) => layer.route?.path === '/:id' && layer.route.methods.delete
    );
    assert.ok(deleteLayer, 'DELETE /:id route should exist');

    const req = {
      headers: { authorization: `Bearer ${orgAToken}` },
      params: { id: 'orgB_doc_999' },
      orgId: 'orgA_id',
    };
    let capturedErr = null;
    const handler = deleteLayer.route.stack[deleteLayer.route.stack.length - 1].handle;
    await handler(req, {}, (err) => {
      capturedErr = err;
    });

    assert.deepEqual(capturedDeleteFilter, { _id: 'orgB_doc_999', orgId: 'orgA_id' });
    assert.equal(chunkDeleteCalled, false);
    assert.equal(capturedErr?.statusCode, 404);
    assert.equal(capturedErr?.code, 'DOCUMENT_NOT_FOUND');
  } finally {
    Organization.findById = originalOrgFindById;
    Document.findOneAndDelete = originalDocFindOneAndDelete;
    Chunk.deleteMany = originalChunkDeleteMany;
  }
});
