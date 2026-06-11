/**
 * Standalone worker entrypoint. Starts a Worker per queue.
 * Run with: `node dist/jobs/worker.js` (or `tsx src/jobs/worker.ts` in dev).
 */
import { Worker } from 'bullmq';
import { logger, redisBull, disconnectPrisma, disconnectRedis } from '../config';
import { initConnectors } from '../connectors';
import { QUEUE_NAMES } from './queues';
import { ingestProcessor }           from './processors/ingest.processor';
import { slaMonitorProcessor }       from './processors/sla-monitor.processor';
import { notificationsProcessor }    from './processors/notifications.processor';
import { analyticsRollupProcessor }  from './processors/analytics-rollup.processor';
import { maintenanceProcessor }      from './processors/maintenance.processor';
import { scheduleRepeatables } from './scheduler';

async function main(): Promise<void> {
  initConnectors();

  const concurrency = 5;
  const workers = [
    new Worker(QUEUE_NAMES.INGEST,        ingestProcessor,          { connection: redisBull, concurrency }),
    new Worker(QUEUE_NAMES.SLA_MONITOR,   slaMonitorProcessor,      { connection: redisBull, concurrency: 1 }),
    new Worker(QUEUE_NAMES.NOTIFICATIONS, notificationsProcessor,   { connection: redisBull, concurrency: 10 }),
    new Worker(QUEUE_NAMES.ANALYTICS,     analyticsRollupProcessor, { connection: redisBull, concurrency: 1 }),
    new Worker(QUEUE_NAMES.MAINTENANCE,   maintenanceProcessor,     { connection: redisBull, concurrency: 1 }),
  ];

  for (const w of workers) {
    w.on('completed', (job, result) => logger.debug({ queue: w.name, jobId: job.id, result }, 'job completed'));
    w.on('failed',    (job, err) => logger.error({ queue: w.name, jobId: job?.id, err }, 'job failed'));
    w.on('error',     (err) => logger.error({ queue: w.name, err }, 'worker error'));
  }

  await scheduleRepeatables();
  logger.info({ queues: workers.map((w) => w.name) }, 'worker started');

  const shutdown = async (signal: string) => {
    logger.warn({ signal }, 'worker shutting down');
    for (const w of workers) {
      try { await w.close(); } catch (err) { logger.warn({ err }, 'worker close failed'); }
    }
    await disconnectPrisma();
    await disconnectRedis();
    process.exit(0);
  };

  process.on('SIGINT',  () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  logger.error({ err }, 'worker failed to start');
  process.exit(1);
});
