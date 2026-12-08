import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Organization } from '../models/Organization.js';
import { AppError } from '../utils/errors.js';

/**
 * Verify admin JWT and attach orgId strictly from the verified token payload.
 */
export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication token is missing.', 401, 'UNAUTHORIZED');
    }

    if (!env.jwtSecret) {
      throw new AppError('JWT_SECRET is not configured on the server.', 500, 'SERVER_MISCONFIGURED');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new AppError('Invalid or expired authentication token.', 401, 'INVALID_JWT');
    }

    if (!decoded?.orgId) {
      throw new AppError('Invalid authentication token payload.', 401, 'INVALID_JWT');
    }

    const org = await Organization.findById(decoded.orgId).select('_id name email');
    if (!org) {
      throw new AppError('Organization account not found.', 401, 'ORG_NOT_FOUND');
    }

    req.orgId = org._id;
    req.org = org;
    next();
  } catch (err) {
    next(err);
  }
}
