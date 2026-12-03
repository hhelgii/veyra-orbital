import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { createReservationSchema, type ApiErrorResponse } from '@veyra/shared';
import { validateBody } from '../../middleware/validate.js';
import { createReservationHandler } from './reservation.controller.js';

/**
 * Per-IP limit on reservation submissions: generous for a real guest
 * (corrections, retries), tight enough to stop scripted spam. In-memory, so
 * it is per API instance, which is adequate for a single-instance deploy.
 */
const createReservationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) => {
    const payload: ApiErrorResponse = {
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many reservation attempts. Please wait a few minutes and try again.',
      },
    };
    res.status(429).json(payload);
  },
});

export const reservationsRouter = Router();

// Only POST exists: there is deliberately no lookup by reference code, as a
// short code alone must never expose a guest's personal details.
reservationsRouter.post('/', createReservationLimiter, validateBody(createReservationSchema), createReservationHandler);
