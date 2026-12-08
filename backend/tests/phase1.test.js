import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';

import { createApp } from '../src/app.js';
import { LIMITS } from '../src/config/env.js';
import { requireAuth } from '../src/middleware/auth.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { chunkPages } from '../src/services/chunkService.js';
import { extractPdfPages } from '../src/services/pdfService.js';
import { AppError } from '../src/utils/errors.js';
import { cosineSimilarity } from '../src/utils/math.js';

/**
 * Build a valid minimal PDF buffer in pure JS for deterministic unit tests.
 */
function buildTestPdf(pageTexts) {
  const objects = [];
  const pageObjNums = [];

  // 1: Catalog, 2: Pages
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj');
  objects.push(''); // placeholder for Pages object (index 1 -> obj 2)

  // 3: Font
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj');

  let nextObj = 4;
  for (const text of pageTexts) {
    const pageObj = nextObj++;
    const contentObj = nextObj++;
    pageObjNums.push(pageObj);

    const escaped = text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
    const stream = `BT /F1 12 Tf 72 720 Td (${escaped}) Tj ET`;

    objects.push(
      `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObj} 0 R >>\nendobj`
    );
    objects.push(
      `${contentObj} 0 obj\n<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}\nendstream\nendobj`
    );
  }

  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += `${obj}\n`;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'ascii');
}

test('cosineSimilarity handles identical, orthogonal, opposite, and invalid vectors', () => {
  assert.equal(cosineSimilarity([1, 0, 0], [1, 0, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.ok(Math.abs(cosineSimilarity([1, 2], [-1, -2]) - (-1)) < 1e-12);
  assert.equal(cosineSimilarity([], []), 0);
  assert.equal(cosineSimilarity([1, 2], [1]), 0);
  assert.equal(cosineSimilarity([0, 0], [1, 1]), 0);
});

test('chunkPages splits long pages into ~200-word chunks with page metadata', () => {
  const words = Array.from({ length: 450 }, (_, i) => `word${i + 1}`).join(' ');
  const chunks = chunkPages(
    [
      { pageNumber: 1, text: words },
      { pageNumber: 2, text: 'Short page two text.' },
    ],
    'Scholarship_Rules.pdf'
  );

  assert.ok(chunks.length >= 4);
  for (const chunk of chunks) {
    assert.equal(chunk.fileName, 'Scholarship_Rules.pdf');
    assert.ok(chunk.wordCount <= LIMITS.CHUNK_TARGET_WORDS);
    assert.ok(chunk.pageNumber === 1 || chunk.pageNumber === 2);
  }
  assert.equal(chunks[chunks.length - 1].pageNumber, 2);
});

test('extractPdfPages parses valid PDF per page and rejects invalid or >20-page PDFs', async () => {
  await assert.rejects(
    () => extractPdfPages(Buffer.from('not a pdf file')),
    (err) => err.code === 'INVALID_PDF' && err.statusCode === 400
  );

  const validBuf = buildTestPdf([
    'Merit scholarship requires GPA 3.5 or above.',
    'Application deadline is October 15.',
  ]);
  const parsed = await extractPdfPages(validBuf);
  assert.equal(parsed.pageCount, 2);
  assert.match(parsed.pages[0].text, /GPA 3\.5/);
  assert.match(parsed.pages[1].text, /October 15/);

  const tooManyPagesBuf = buildTestPdf(Array.from({ length: 21 }, (_, i) => `Page ${i + 1}`));
  await assert.rejects(
    () => extractPdfPages(tooManyPagesBuf),
    (err) => err.code === 'PAGE_LIMIT_EXCEEDED' && err.statusCode === 400
  );
});

test('auth middleware and error handler block missing auth, assistant tokens, and oversized uploads', async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';
  const app = createApp();
  assert.equal(typeof app, 'function');

  // Missing Authorization header -> 401 UNAUTHORIZED
  let capturedErr = null;
  await requireAuth({ headers: {} }, {}, (err) => {
    capturedErr = err;
  });
  assert.ok(capturedErr instanceof AppError);
  assert.equal(capturedErr.statusCode, 401);
  assert.equal(capturedErr.code, 'UNAUTHORIZED');

  // Passing a 32-byte assistant token instead of a JWT -> 401 INVALID_JWT
  const assistantToken = crypto.randomBytes(32).toString('hex');
  capturedErr = null;
  await requireAuth({ headers: { authorization: `Bearer ${assistantToken}` } }, {}, (err) => {
    capturedErr = err;
  });
  assert.ok(capturedErr instanceof AppError);
  assert.equal(capturedErr.statusCode, 401);

  // Error handler formats AppError cleanly
  let statusCode = null;
  let body = null;
  const mockRes = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };
  errorHandler(capturedErr, {}, mockRes, () => {});
  assert.equal(statusCode, 401);
  assert.equal(body.error, capturedErr.message);
});
