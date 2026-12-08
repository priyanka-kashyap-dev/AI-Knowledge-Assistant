import express from 'express';
import rateLimit from 'express-rate-limit';
import { runAskPipeline } from '../services/askPipeline.js';
import { Organization } from '../models/Organization.js';
import { AppError } from '../utils/errors.js';

const router = express.Router();

const askRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many assistant requests. Please wait a minute and try again.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
});

// Public endpoint to verify assistant token & show org name on chat page (no private data exposed)
router.get('/assistant/:token', async (req, res, next) => {
  try {
    const token = String(req.params.token || '').trim();
    if (!token) {
      throw new AppError('Assistant token is required.', 400, 'INVALID_TOKEN');
    }

    const org = await Organization.findOne({ assistantToken: token })
      .select('name')
      .lean();

    if (!org) {
      throw new AppError('Invalid or expired assistant token.', 401, 'INVALID_TOKEN');
    }

    res.json({
      organizationName: org.name,
      valid: true,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/ask', askRateLimiter, async (req, res, next) => {
  try {
    const result = await runAskPipeline({
      token: req.body?.token,
      question: req.body?.question,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
