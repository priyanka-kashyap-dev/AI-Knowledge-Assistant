import path from 'path';
import express from 'express';
import multer from 'multer';
import { LIMITS } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { Chunk } from '../models/Chunk.js';
import { Document } from '../models/Document.js';
import { chunkPages } from '../services/chunkService.js';
import { embedTexts } from '../services/geminiService.js';
import { extractPdfPages } from '../services/pdfService.js';
import { retrieveRelevantChunks } from '../services/retrievalService.js';
import { AppError } from '../utils/errors.js';

const router = express.Router();

// Store uploads strictly in memory; PDFs are never persisted to disk or served publicly.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: LIMITS.MAX_PDF_BYTES,
  },
});

function sanitizeFileName(rawName) {
  const base = path.basename(String(rawName || 'document.pdf')).replace(/[^\w.\-() ]+/g, '_').trim();
  return base || 'document.pdf';
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const documents = await Document.find({ orgId: req.orgId })
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      documents,
      limits: {
        documentCount: documents.length,
        maxDocuments: LIMITS.MAX_DOCS_PER_ORG,
        maxPagesPerPdf: LIMITS.MAX_PAGES_PER_PDF,
        maxPdfSizeMb: Math.round(LIMITS.MAX_PDF_BYTES / (1024 * 1024)),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/upload', requireAuth, upload.single('file'), async (req, res, next) => {
  let createdDocId = null;

  try {
    if (!req.file) {
      throw new AppError('Please attach a PDF file using the "file" field.', 400, 'MISSING_FILE');
    }

    const existingCount = await Document.countDocuments({ orgId: req.orgId });
    if (existingCount >= LIMITS.MAX_DOCS_PER_ORG) {
      throw new AppError(
        `Document limit reached (${LIMITS.MAX_DOCS_PER_ORG} PDFs max per organization). Delete an existing document first.`,
        400,
        'DOCUMENT_LIMIT_EXCEEDED',
        { count: existingCount, maxDocuments: LIMITS.MAX_DOCS_PER_ORG }
      );
    }

    const fileName = sanitizeFileName(req.file.originalname);
    const isPdfExt = path.extname(fileName).toLowerCase() === '.pdf';
    const isPdfMime =
      req.file.mimetype === 'application/pdf' || req.file.mimetype === 'application/x-pdf';
    if (!isPdfExt && !isPdfMime) {
      throw new AppError('Only PDF files are allowed.', 400, 'INVALID_PDF');
    }

    const { pageCount, pages } = await extractPdfPages(req.file.buffer);
    const chunks = chunkPages(pages, fileName);

    if (chunks.length === 0) {
      throw new AppError('Failed to extract usable text chunks from PDF.', 422, 'PROCESSING_FAILED');
    }

    const doc = await Document.create({
      orgId: req.orgId,
      fileName,
      pageCount,
      sizeBytes: req.file.size,
      chunkCount: chunks.length,
      status: 'processing',
    });
    createdDocId = doc._id;

    const embeddings = await embedTexts(
      chunks.map((c) => c.text),
      'RETRIEVAL_DOCUMENT'
    );

    const chunkDocs = chunks.map((chunk, idx) => ({
      orgId: req.orgId,
      documentId: doc._id,
      fileName: chunk.fileName,
      pageNumber: chunk.pageNumber,
      chunkIndex: chunk.chunkIndex,
      text: chunk.text,
      wordCount: chunk.wordCount,
      embedding: embeddings[idx],
    }));

    await Chunk.insertMany(chunkDocs);

    doc.status = 'ready';
    await doc.save();

    res.status(201).json({
      document: doc,
      chunksIndexed: chunkDocs.length,
    });
  } catch (err) {
    if (createdDocId) {
      await Promise.allSettled([
        Chunk.deleteMany({ documentId: createdDocId, orgId: req.orgId }),
        Document.deleteOne({ _id: createdDocId, orgId: req.orgId }),
      ]);
    }
    next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const doc = await Document.findOneAndDelete({
      _id: req.params.id,
      orgId: req.orgId,
    });

    if (!doc) {
      throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');
    }

    await Chunk.deleteMany({
      documentId: doc._id,
      orgId: req.orgId,
    });

    res.json({
      deleted: true,
      documentId: doc._id,
      fileName: doc.fileName,
    });
  } catch (err) {
    next(err);
  }
});

// Phase 1 admin-only retrieval verification endpoint (strictly scoped by JWT orgId)
router.post('/search', requireAuth, async (req, res, next) => {
  try {
    const query = String(req.body?.query || '').trim();
    const topK = Math.min(10, Math.max(1, Number(req.body?.topK || LIMITS.TOP_K_CHUNKS)));

    if (!query) {
      throw new AppError('Search query cannot be empty.', 400, 'EMPTY_QUESTION');
    }

    const results = await retrieveRelevantChunks(req.orgId, query, topK);
    res.json({
      query,
      results: results.map((r) => ({
        fileName: r.fileName,
        pageNumber: r.pageNumber,
        chunkIndex: r.chunkIndex,
        score: Number(r.score.toFixed(4)),
        text: r.text,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
