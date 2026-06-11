/**
 * Manual ingestion runner.
 * Usage: `npm run job:ingest -- [platformCode] [limit]`
 */
import { initConnectors } from '../../connectors';
import { ingestProcessor } from '../processors/ingest.processor';
import { disconnectPrisma, disconnectRedis, logger } from '../../config';

async function main(): Promise<void> {
  initConnectors();
  const platformCode = process.argv[2];
  const limit = process.argv[3] ? Number(process.argv[3]) : undefined;
  const result = await ingestProcessor({ data: { platformCode, limit } } as never);
  logger.info(result, 'ingest run complete');
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(async () => { await disconnectPrisma(); await disconnectRedis(); });
