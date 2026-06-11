import { createApp } from './app';
import { env, logger, disconnectPrisma, disconnectRedis } from './config';
import { initConnectors } from './connectors';
import { scheduleRepeatables } from './jobs';

async function main(): Promise<void> {
  initConnectors();

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info({ port: env.port, env: env.nodeEnv }, 'API listening');
  });

  // Schedule repeatable jobs from the API process too — BullMQ deduplicates
  // by repeat key, so it's safe to call from both API and worker.
  try { await scheduleRepeatables(); }
  catch (err) { logger.warn({ err }, 'failed to schedule repeatables from API'); }

  const shutdown = async (signal: string) => {
    logger.warn({ signal }, 'API shutting down');
    server.close((err) => err && logger.error({ err }, 'http close error'));
    await disconnectPrisma();
    await disconnectRedis();
    process.exit(0);
  };

  process.on('SIGINT',  () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => logger.error({ reason }, 'unhandledRejection'));
  process.on('uncaughtException',  (err)    => logger.error({ err },    'uncaughtException'));
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Fatal startup error', err);
  process.exit(1);
});
