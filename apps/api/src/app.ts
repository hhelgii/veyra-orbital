import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFoundHandler } from './middleware/not-found.js';
import { reservationsRouter } from './modules/reservations/reservation.routes.js';
import { healthRouter } from './modules/health/health.routes.js';

export function createApp(): Express {
  const app = express();
  // Behind a proxy, req.ip must be the visitor's (rate limiting keys on it).
  app.set('trust proxy', env.TRUST_PROXY);

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins.length > 0 ? allowedOrigins : false,
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/health', healthRouter);
  app.use('/api/reservations', reservationsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
