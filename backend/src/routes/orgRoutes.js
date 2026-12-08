import crypto from 'crypto';
import express from 'express';
import { env, LIMITS } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { Document } from '../models/Document.js';
import { Organization } from '../models/Organization.js';
import { AppError } from '../utils/errors.js';

const router = express.Router();

function buildAssistantLinks(assistantToken) {
  const baseUrl = env.frontendUrl.replace(/\/$/, '');
  const assistantUrl = `${baseUrl}/assistant/${assistantToken}`;
  const embedCode = `<iframe src="${assistantUrl}?embed=1" width="420" height="620" style="border:1px solid #e2e8f0;border-radius:12px;" title="AI Knowledge Assistant"></iframe>`;
  return { assistantUrl, embedCode };
}

router.get('/dashboard', requireAuth, async (req, res, next) => {
  try {
    const [org, documentCount] = await Promise.all([
      Organization.findById(req.orgId).select('-passwordHash').lean(),
      Document.countDocuments({ orgId: req.orgId }),
    ]);

    if (!org) {
      throw new AppError('Organization not found.', 404, 'ORG_NOT_FOUND');
    }

    const { assistantUrl, embedCode } = buildAssistantLinks(org.assistantToken);

    res.json({
      organization: {
        id: org._id,
        name: org.name,
        email: org.email,
        assistantToken: org.assistantToken,
        usage: org.usage,
      },
      assistantUrl,
      embedCode,
      limits: {
        documentCount,
        maxDocuments: LIMITS.MAX_DOCS_PER_ORG,
        maxPagesPerPdf: LIMITS.MAX_PAGES_PER_PDF,
        maxPdfSizeMb: Math.round(LIMITS.MAX_PDF_BYTES / (1024 * 1024)),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/regenerate-token', requireAuth, async (req, res, next) => {
  try {
    const newToken = crypto.randomBytes(32).toString('hex');
    const org = await Organization.findByIdAndUpdate(
      req.orgId,
      { assistantToken: newToken },
      { new: true }
    ).select('assistantToken');

    if (!org) {
      throw new AppError('Organization not found.', 404, 'ORG_NOT_FOUND');
    }

    const { assistantUrl, embedCode } = buildAssistantLinks(org.assistantToken);
    res.json({
      assistantToken: org.assistantToken,
      assistantUrl,
      embedCode,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
