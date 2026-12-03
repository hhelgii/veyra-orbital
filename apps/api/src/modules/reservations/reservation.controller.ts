import type { RequestHandler } from 'express';
import type { ApiSuccessResponse, CreateReservationInput, ReservationRecord } from '@veyra/shared';
import { createReservation } from './reservation.service.js';

/** POST /api/reservations. The body was parsed by validateBody(createReservationSchema). */
export const createReservationHandler: RequestHandler = async (req, res, next) => {
  try {
    const record = await createReservation(req.body as CreateReservationInput);
    const payload: ApiSuccessResponse<ReservationRecord> = { success: true, data: record };
    res.status(201).json(payload);
  } catch (error) {
    next(error);
  }
};
