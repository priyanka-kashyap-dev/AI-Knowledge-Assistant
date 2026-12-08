import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env first, then backend/.env if present
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const LIMITS = {
  MAX_DOCS_PER_ORG: 10,
  MAX_PAGES_PER_PDF: 20,
  MAX_PDF_BYTES: 10 * 1024 * 1024, // 10 MB
  CHUNK_TARGET_WORDS: 200,
  CHUNK_OVERLAP_WORDS: 30,
  TOP_K_CHUNKS: 5,
};

export const env = {
  get port() {
    return Number(process.env.PORT || 3000);
  },
  get nodeEnv() {
    return process.env.NODE_ENV || 'development';
  },
  get frontendUrl() {
    return process.env.FRONTEND_URL || 'http://localhost:4200';
  },
  get mongodbUri() {
    return process.env.MONGODB_URI || '';
  },
  get jwtSecret() {
    return process.env.JWT_SECRET || '';
  },
  get jwtExpiresIn() {
    return process.env.JWT_EXPIRES_IN || '7d';
  },
  get geminiApiKey() {
    return process.env.GEMINI_API_KEY || '';
  },
  get geminiModel() {
    return process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
  },
  get geminiFallbackModel() {
    return process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite';
  },
  get geminiThinkingLevel() {
    return process.env.GEMINI_THINKING_LEVEL || 'LOW';
  },
  get geminiEmbeddingModel() {
    return process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';
  },
  get geminiEmbeddingDimensions() {
    return Number(process.env.GEMINI_EMBEDDING_DIMENSIONS || 768);
  },
  get layaBaseUrl() {
    return process.env.LAYA_BASE_URL || 'http://127.0.0.1:8000';
  },
  get layaConfidenceThreshold() {
    return Number(process.env.LAYA_CONFIDENCE_THRESHOLD || 0.6);
  },
};
