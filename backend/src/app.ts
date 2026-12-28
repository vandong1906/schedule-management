import cookieParser from 'cookie-parser';
import express from 'express';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/error.js';
import { authRouter } from './routes/auth.js';
import { healthRouter } from './routes/health.js';
import { labelsRouter } from './routes/labels.js';
import { tasksRouter } from './routes/tasks.js';

export function createApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());
  app.use(cookieParser());

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);

  app.use('/api/tasks', requireAuth, tasksRouter);
  app.use('/api/labels', requireAuth, labelsRouter);

  app.use('/api', notFound);
  app.use(errorHandler);
  return app;
}
