import { env, logger } from '../config';
import { ingestQueue, slaMonitorQueue, analyticsQueue, maintenanceQueue, QUEUE_NAMES } from './queues';

/**
 * Schedule repeatable jobs. Idempotent: BullMQ deduplicates repeat keys.
 * Called on worker boot and on API boot (multiple callers won't double-fire).
 */
export async function scheduleRepeatables(): Promise<void> {
  await ingestQueue.add(
    'tick',
    {},
    { jobId: 'cron:ingest', repeat: { every: env.connectors.pollIntervalMs } },
  );

  await slaMonitorQueue.add(
    'tick',
    {},
    { jobId: 'cron:sla-monitor', repeat: { every: 60_000 } }, // every minute
  );

  await analyticsQueue.add(
    'tick',
    {},
    { jobId: 'cron:analytics-rollup', repeat: { every: 60_000 } },
  );

  await maintenanceQueue.add(
    'tick',
    {},
    { jobId: 'cron:maintenance', repeat: { every: 5 * 60_000 } }, // every 5 minutes
  );

  logger.info({
    ingestEvery:     env.connectors.pollIntervalMs,
    slaEvery:        60_000,
    analyticsEvery:  60_000,
    maintenanceEvery: 300_000,
  }, 'queues: repeatable jobs scheduled');
  void QUEUE_NAMES;
}
