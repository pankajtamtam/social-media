import type { Job } from 'bullmq';
import { redis, logger } from '../../config';
import { DashboardService } from '../../services';

/**
 * Recompute the dashboard summary every interval and cache it in Redis for
 * 60s so the UI hits a single key. Cheap KPIs only; heavier reports run on
 * demand via the /analytics routes.
 */
export async function analyticsRollupProcessor(_job: Job): Promise<{ cachedFor: number }> {
  const summary = await DashboardService.summary();
  await redis.set('dashboard:summary', JSON.stringify(summary, (_k, v) => (typeof v === 'bigint' ? v.toString() : v)), 'EX', 60);
  logger.debug('dashboard summary cached');
  return { cachedFor: 60 };
}
