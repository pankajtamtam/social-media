/**
 * Inspect failed jobs across queues.
 * Usage: `npm run queue:failed -- [queueName]`
 */
import { ingestQueue, slaMonitorQueue, notificationsQueue, analyticsQueue, maintenanceQueue, QUEUE_NAMES } from '../queues';
import { disconnectPrisma, disconnectRedis } from '../../config';

const queueByName: Record<string, typeof ingestQueue> = {
  [QUEUE_NAMES.INGEST]:        ingestQueue,
  [QUEUE_NAMES.SLA_MONITOR]:   slaMonitorQueue,
  [QUEUE_NAMES.NOTIFICATIONS]: notificationsQueue,
  [QUEUE_NAMES.ANALYTICS]:     analyticsQueue,
  [QUEUE_NAMES.MAINTENANCE]:   maintenanceQueue,
};

async function main(): Promise<void> {
  const target = process.argv[2];
  const queues = target ? [queueByName[target]].filter(Boolean) : Object.values(queueByName);
  for (const q of queues) {
    const failed = await q!.getFailed(0, 50);
    process.stdout.write(`# ${q!.name}: ${failed.length} failed\n`);
    for (const f of failed) {
      process.stdout.write(`  [${f.id}] attempts=${f.attemptsMade} failedReason=${f.failedReason}\n`);
    }
  }
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(async () => { await disconnectPrisma(); await disconnectRedis(); });
