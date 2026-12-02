import type { RequestHandler } from 'express';
import type { ApiErrorResponse } from '@veyra/shared';

export const notFoundHandler: RequestHandler = (req, res) => {
  const payload: ApiErrorResponse = {
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found.`,
    },
  };
  res.status(404).json(payload);
};
