import type { Request, Response } from 'express';
import { query, getPoolStatus } from '../lib/database';
import { success, error } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

const START_TIME = Date.now();

export class HealthController {
  check = asyncHandler(async (_req: Request, res: Response) => {
    const checks: Record<string, boolean | number | string> = { api: true };
    let dbHealthy = false;
    let dbLatencyMs = 0;

    try {
      const dbStart = Date.now();
      await query('SELECT 1');
      dbLatencyMs = Date.now() - dbStart;
      dbHealthy = true;
    } catch {
      dbHealthy = false;
    }

    checks.database = dbHealthy;
    checks.dbLatencyMs = dbLatencyMs;

    const poolStatus = await getPoolStatus();

    if (dbHealthy) {
      success(res, {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.floor((Date.now() - START_TIME) / 1000),
        version: process.env.npm_package_version || '2.0.0',
        environment: process.env.NODE_ENV || 'development',
        memoryUsage: process.memoryUsage(),
        poolStatus,
        checks,
      });
    } else {
      error(res, 'Servico indisponivel', 503, 'HEALTH_CHECK_FAILED', checks);
    }
  });
}

