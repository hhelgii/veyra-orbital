import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';

/**
 * Validates req.body against a Zod schema and replaces req.body with the
 * parsed/sanitized value. Validation errors are forwarded to errorHandler.
 */
export function validateBody<T extends ZodTypeAny>(schema: T): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(result.error);
      return;
    }
    req.body = result.data;
    next();
  };
}
