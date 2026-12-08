import multer from 'multer';
import { LIMITS } from '../config/env.js';
import { AppError } from '../utils/errors.js';

/**
 * Global Express error-handling middleware returning structured JSON errors.
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxMb = Math.round(LIMITS.MAX_PDF_BYTES / (1024 * 1024));
      return res.status(400).json({
        error: `PDF exceeds maximum allowed size of ${maxMb} MB.`,
        code: 'FILE_TOO_LARGE',
      });
    }
    return res.status(400).json({
      error: err.message || 'File upload error.',
      code: err.code || 'UPLOAD_ERROR',
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  if (err?.name === 'ValidationError') {
    return res.status(400).json({
      error: err.message,
      code: 'VALIDATION_ERROR',
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid resource identifier.',
      code: 'INVALID_ID',
    });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({
    error: 'An unexpected server error occurred.',
    code: 'INTERNAL_ERROR',
  });
}
