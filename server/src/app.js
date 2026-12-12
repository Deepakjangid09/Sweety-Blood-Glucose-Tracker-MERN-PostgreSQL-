import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/env.js';
import { getPool } from './db/pool.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createAuthRouter } from './routes/auth.js';
import { createReadingsRouter } from './routes/readings.js';
import { createReportsRouter } from './routes/reports.js';
import { getLocalTodayString } from './utils/dateUtils.js';

export function createApp({
  db = getPool(),
  getToday = () => getLocalTodayString(),
} = {}) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: config.clientUrl,
      credentials: false,
    })
  );
  app.use(express.json());

  app.get('/api/health', async (_req, res, next) => {
    try {
      await db.query('SELECT 1');
      res.status(200).json({ status: 'ok', service: 'sweety-api' });
    } catch (err) {
      next(err);
    }
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/readings', createReadingsRouter(db, getToday));
  app.use('/api/reports', createReportsRouter(db, getToday));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found.' });
  });

  app.use(errorHandler);

  return app;
}
