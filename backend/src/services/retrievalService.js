import { LIMITS } from '../config/env.js';
import { Chunk } from '../models/Chunk.js';
import { AppError } from '../utils/errors.js';
import { cosineSimilarity } from '../utils/math.js';
import { embedQuery, embedTexts } from './geminiService.js';

/**
 * Retrieve the top-K most relevant chunks strictly filtered by orgId before ranking.
 *
 * @param {string|import('mongoose').Types.ObjectId} orgId
 * @param {string} question
 * @param {number} topK
 */
export async function retrieveRelevantChunks(orgId, question, topK = LIMITS.TOP_K_CHUNKS) {
  if (!orgId) {
    throw new AppError('Organization context is required for retrieval.', 400, 'MISSING_ORG_ID');
  }

  // Strictly scope database query by orgId BEFORE similarity ranking
  const orgChunks = await Chunk.find({ orgId })
    .select('_id documentId fileName pageNumber chunkIndex text embedding')
    .lean();

  if (orgChunks.length === 0) {
    return [];
  }

  const queryEmbedding = await embedQuery(question);

  const scored = orgChunks.map((chunk) => ({
    _id: chunk._id,
    documentId: chunk.documentId,
    fileName: chunk.fileName,
    pageNumber: chunk.pageNumber,
    chunkIndex: chunk.chunkIndex,
    text: chunk.text,
    score: cosineSimilarity(queryEmbedding, chunk.embedding),
  }));

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

/**
 * Select the single best ~200-word chunk per query/condition, strictly scoped by orgId.
 * Uses a single batch embedding call for all condition queries.
 */
export async function matchBestChunksForQueries(orgId, queries) {
  if (!orgId) {
    throw new AppError('Organization context is required for retrieval.', 400, 'MISSING_ORG_ID');
  }
  if (!Array.isArray(queries) || queries.length === 0) {
    return [];
  }

  const orgChunks = await Chunk.find({ orgId })
    .select('_id documentId fileName pageNumber chunkIndex text embedding')
    .lean();

  if (orgChunks.length === 0) {
    return queries.map(() => null);
  }

  const queryEmbeddings = await embedTexts(queries, 'RETRIEVAL_QUERY');

  return queryEmbeddings.map((qVec) => {
    let bestChunk = null;
    let bestScore = -Infinity;

    for (const chunk of orgChunks) {
      const score = cosineSimilarity(qVec, chunk.embedding);
      if (score > bestScore) {
        bestScore = score;
        bestChunk = {
          _id: chunk._id,
          documentId: chunk.documentId,
          fileName: chunk.fileName,
          pageNumber: chunk.pageNumber,
          chunkIndex: chunk.chunkIndex,
          text: chunk.text,
          score,
        };
      }
    }

    return bestChunk;
  });
}
