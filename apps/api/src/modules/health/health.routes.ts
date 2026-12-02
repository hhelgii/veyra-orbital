import { Router } from 'express';
import type { ApiSuccessResponse, HealthCheckData } from '@veyra/shared';
import { env } from '../../config/env.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  const payload: ApiSuccessResponse<HealthCheckData> = {
    success: true,
    data: {
      status: 'ok',
      service: 'veyra-orbital-api',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    },
  };
  res.status(200).json(payload);
});
