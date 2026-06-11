import type { Request, Response } from 'express';
import { prisma, redis } from '../config';
import { asyncHandler } from '../utils/async-handler';

export const HealthController = {
  health: (_req: Request, res: Response) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  },

  ready: asyncHandler(async (_req: Request, res: Response) => {
    const checks: Record<string, { ok: boolean; details?: string }> = {};
    try {
      await prisma.$queryRaw`SELECT 1`;
      checks.db = { ok: true };
    } catch (err) {
      checks.db = { ok: false, details: err instanceof Error ? err.message : 'unknown' };
    }
    try {
      const pong = await redis.ping();
      checks.redis = { ok: pong === 'PONG' };
    } catch (err) {
      checks.redis = { ok: false, details: err instanceof Error ? err.message : 'unknown' };
    }
    const ok = Object.values(checks).every((c) => c.ok);
    res.status(ok ? 200 : 503).json({ status: ok ? 'ready' : 'degraded', checks });
  }),

  version: (_req: Request, res: Response) => {
    res.json({
      name: 'orm-platform-backend',
      version: '1.0.0',
      commit:  process.env.GIT_COMMIT ?? 'unknown',
      builtAt: process.env.BUILD_TIME ?? 'unknown',
      node:    process.version,
    });
  },
};
