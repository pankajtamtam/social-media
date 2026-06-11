import Redis, { type RedisOptions } from 'ioredis';
import { env } from './env';
import { logger } from './logger';

const baseOptions: RedisOptions = {
  maxRetriesPerRequest: null, // required by BullMQ
  enableReadyCheck: true,
};

function build(name: string): Redis {
  const client = new Redis(env.redisUrl, baseOptions);
  client.on('error', (err) => logger.error({ err, name }, 'redis error'));
  client.on('connect', () => logger.info({ name }, 'redis connected'));
  return client;
}

export const redis    = build('app');
export const redisSub = build('subscriber'); // pub/sub if needed later

/**
 * BullMQ ships its own bundled `ioredis`. Passing a Redis instance trips the
 * type checker because the protected fields don't unify across copies. We
 * hand BullMQ a plain options object instead — it constructs its own client.
 */
function parseRedisOpts(url: string): { host: string; port: number; password?: string; db?: number; maxRetriesPerRequest: null } {
  const u = new URL(url);
  const db = u.pathname && u.pathname.length > 1 ? Number(u.pathname.slice(1)) : 0;
  return {
    host:     u.hostname,
    port:     Number(u.port) || 6379,
    password: u.password || undefined,
    db:       Number.isFinite(db) ? db : 0,
    maxRetriesPerRequest: null,
  };
}

export const redisBull = parseRedisOpts(env.redisUrl);

export async function disconnectRedis(): Promise<void> {
  await Promise.all([redis.quit(), redisSub.quit()].map((p) => p.catch(() => undefined)));
}
