import { slaMonitorProcessor } from '../processors/sla-monitor.processor';
import { disconnectPrisma, disconnectRedis, logger } from '../../config';

async function main(): Promise<void> {
  const result = await slaMonitorProcessor({} as never);
  logger.info(result, 'sla sweep complete');
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(async () => { await disconnectPrisma(); await disconnectRedis(); });
