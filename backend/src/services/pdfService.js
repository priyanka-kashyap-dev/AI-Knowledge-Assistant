import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { LIMITS } from '../config/env.js';
import { AppError } from '../utils/errors.js';

/**
 * Validate PDF buffer, enforce max page limit, and extract text page-by-page using pdfjs-dist.
 *
 * @param {Buffer} buffer
 * @returns {Promise<{pageCount: number, pages: Array<{pageNumber: number, text: string}>}>}
 */
export async function extractPdfPages(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) {
    throw new AppError('Invalid or empty PDF file.', 400, 'INVALID_PDF');
  }

  const header = buffer.subarray(0, 5).toString('ascii');
  if (header !== '%PDF-') {
    throw new AppError('Uploaded file is not a valid PDF document.', 400, 'INVALID_PDF');
  }

  let pdfDoc;
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useWorkerFetch: false,
      isEvalSupported: false,
      verbosity: 0,
    });
    pdfDoc = await loadingTask.promise;
  } catch {
    throw new AppError('Failed to parse PDF document. The file may be corrupted or encrypted.', 400, 'INVALID_PDF');
  }

  try {
    const pageCount = pdfDoc.numPages;
    if (!pageCount || pageCount < 1) {
      throw new AppError('PDF document contains no pages.', 400, 'INVALID_PDF');
    }

    if (pageCount > LIMITS.MAX_PAGES_PER_PDF) {
      throw new AppError(
        `PDF has ${pageCount} pages, exceeding the maximum limit of ${LIMITS.MAX_PAGES_PER_PDF} pages.`,
        400,
        'PAGE_LIMIT_EXCEEDED',
        { pageCount, maxPages: LIMITS.MAX_PAGES_PER_PDF }
      );
    }

    const pages = [];
    let totalTextLength = 0;

    for (let pageNum = 1; pageNum <= pageCount; pageNum += 1) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

      totalTextLength += pageText.length;
      pages.push({ pageNumber: pageNum, text: pageText });
    }

    if (totalTextLength === 0) {
      throw new AppError(
        'No extractable text found in PDF. Scanned image-only PDFs are not supported.',
        422,
        'PROCESSING_FAILED'
      );
    }

    return { pageCount, pages };
  } finally {
    await pdfDoc.destroy();
  }
}
