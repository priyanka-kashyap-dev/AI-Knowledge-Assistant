import { LIMITS } from '../config/env.js';

/**
 * Split extracted per-page text into overlapping word-bounded chunks.
 * Kept around ~200 words so chunks fit comfortably inside Laya's 512-token window.
 *
 * @param {Array<{pageNumber: number, text: string}>} pages
 * @param {string} fileName
 * @param {number} targetWords
 * @param {number} overlapWords
 * @returns {Array<{fileName: string, pageNumber: number, chunkIndex: number, text: string, wordCount: number}>}
 */
export function chunkPages(
  pages,
  fileName,
  targetWords = LIMITS.CHUNK_TARGET_WORDS,
  overlapWords = LIMITS.CHUNK_OVERLAP_WORDS
) {
  const chunks = [];
  let globalIndex = 0;

  const safeStep = Math.max(1, targetWords - overlapWords);

  for (const page of pages) {
    const normalized = (page.text || '').replace(/\s+/g, ' ').trim();
    if (!normalized) continue;

    const words = normalized.split(' ');
    if (words.length <= targetWords) {
      chunks.push({
        fileName,
        pageNumber: page.pageNumber,
        chunkIndex: globalIndex++,
        text: words.join(' '),
        wordCount: words.length,
      });
      continue;
    }

    for (let start = 0; start < words.length; start += safeStep) {
      const slice = words.slice(start, start + targetWords);
      if (slice.length === 0) break;

      chunks.push({
        fileName,
        pageNumber: page.pageNumber,
        chunkIndex: globalIndex++,
        text: slice.join(' '),
        wordCount: slice.length,
      });

      if (start + targetWords >= words.length) {
        break;
      }
    }
  }

  return chunks;
}
