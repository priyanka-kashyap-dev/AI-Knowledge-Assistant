import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import express from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { Organization } from '../models/Organization.js';
import { AppError } from '../utils/errors.js';

const router = express.Router();

function generateAssistantToken() {
  return crypto.randomBytes(32).toString('hex');
}

function signAdminJwt(orgId) {
  if (!env.jwtSecret) {
    throw new AppError('JWT_SECRET is not configured on the server.', 500, 'SERVER_MISCONFIGURED');
  }
  return jwt.sign({ orgId: orgId.toString() }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

function serializeOrganization(org) {
  return {
    id: org._id,
    name: org.name,
    email: org.email,
    assistantToken: org.assistantToken,
    usage: org.usage,
    createdAt: org.createdAt,
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!name || name.length < 2) {
      throw new AppError('Organization name must be at least 2 characters.', 400, 'VALIDATION_ERROR');
    }
    if (!email || !email.includes('@')) {
      throw new AppError('A valid email address is required.', 400, 'VALIDATION_ERROR');
    }
    if (!password || password.length < 6) {
      throw new AppError('Password must be at least 6 characters.', 400, 'VALIDATION_ERROR');
    }

    const existing = await Organization.findOne({ email }).select('_id').lean();
    if (existing) {
      throw new AppError('An organization with this email already exists.', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const assistantToken = generateAssistantToken();

    const org = await Organization.create({
      name,
      email,
      passwordHash,
      assistantToken,
    });

    const token = signAdminJwt(org._id);
    res.status(201).json({
      token,
      organization: serializeOrganization(org),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      throw new AppError('Email and password are required.', 400, 'VALIDATION_ERROR');
    }

    const org = await Organization.findOne({ email });
    if (!org) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(password, org.passwordHash);
    if (!valid) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const token = signAdminJwt(org._id);
    res.json({
      token,
      organization: serializeOrganization(org),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const org = await Organization.findById(req.orgId).select('-passwordHash');
    if (!org) {
      throw new AppError('Organization not found.', 404, 'ORG_NOT_FOUND');
    }
    res.json({ organization: serializeOrganization(org) });
  } catch (err) {
    next(err);
  }
});

export default router;
