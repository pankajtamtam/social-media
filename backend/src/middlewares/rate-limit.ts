import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { redis, env } from '../config';
import { AppError } from '../errors';

function makeStore(prefix: string): RedisStore {
  return new RedisStore({
    // rate-limit-redis expects sendCommand to return Promise<RedisReply>.
    // ioredis returns the same shape; the cast bridges the unrelated types.
    sendCommand: (...args: string[]) =>
      redis.call(...(args as [string, ...string[]])) as never,
    prefix,
  });
}

export const generalLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max:      env.rateLimit.max,
  standardHeaders: true,
  legacyHeaders:   false,
  store:    makeStore('rl:gen:'),
  handler: (_req, _res, next) => next(AppError.rateLimited()),
});

/** Strict limit for /auth/login — keyed by IP. */
export const loginLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore('rl:login:'),
  handler: (_req, _res, next) => next(AppError.rateLimited('Too many login attempts')),
});

/** Mutating endpoints — keyed by user id when present, else IP. */
export const mutationLimiter = rateLimit({
  windowMs: 60_000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore('rl:mut:'),
  keyGenerator: (req) => req.user?.id?.toString() ?? req.ip ?? 'unknown',
  handler: (_req, _res, next) => next(AppError.rateLimited()),
});
