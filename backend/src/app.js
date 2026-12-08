import cors from 'cors';
import express from 'express';
import { errorHandler } from './middleware/errorHandler.js';
import askRoutes from './routes/askRoutes.js';
import authRoutes from './routes/authRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import orgRoutes from './routes/orgRoutes.js';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'ai-knowledge-assistant-backend' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/org', orgRoutes);
  app.use('/api/documents', documentRoutes);
  app.use('/api', askRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.', code: 'NOT_FOUND' });
  });

  app.use(errorHandler);
  return app;
}
