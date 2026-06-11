import winston from 'winston';
import { env } from './env';

const redactPaths = ['password', 'passwordHash', 'token', 'accessToken', 'refreshToken', 'authorization', 'cookie', 'set-cookie'];

const redactFormat = winston.format((info) => {
  function walk(obj: unknown): unknown {
    if (obj === null || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(walk);
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      out[k] = redactPaths.includes(k.toLowerCase()) ? '[REDACTED]' : walk(v);
    }
    return out;
  }
  return walk(info) as winston.Logform.TransformableInfo;
})();

const devFormat = winston.format.combine(
  redactFormat,
  winston.format.timestamp({ format: 'HH:mm:ss.SSS' }),
  winston.format.printf((info) => {
    const { timestamp, level, message, ...rest } = info as Record<string, unknown> & { timestamp: string; level: string; message: unknown };
    // Drop Winston's internal symbol-keyed meta from the JSON dump
    const cleaned: Record<string, unknown> = {};
    for (const k of Object.keys(rest)) cleaned[k] = (rest as Record<string, unknown>)[k];
    const metaStr = Object.keys(cleaned).length ? ` ${JSON.stringify(cleaned)}` : '';
    return `${timestamp} [${level.toUpperCase()}] ${String(message)}${metaStr}`;
  }),
);

const prodFormat = winston.format.combine(
  redactFormat,
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json(),
);

const baseLogger = winston.createLogger({
  level: env.log.level,
  format: env.isProd ? prodFormat : devFormat,
  transports: [new winston.transports.Console()],
  exitOnError: false,
});

/**
 * Thin pino-style wrapper. Accepts either `(message)` or `(meta, message)`
 * — Winston's underlying types are `(message, ...meta)`, so we adapt here.
 */
type LogFn = {
  (message: string): void;
  (meta: object, message: string): void;
};

export interface Logger {
  error: LogFn;
  warn:  LogFn;
  info:  LogFn;
  http:  LogFn;
  debug: LogFn;
}

function bind(level: 'error' | 'warn' | 'info' | 'http' | 'debug'): LogFn {
  return ((a: object | string, b?: string) => {
    if (typeof a === 'string') {
      baseLogger.log({ level, message: a });
    } else {
      baseLogger.log({ level, message: b ?? '', ...(a as Record<string, unknown>) });
    }
  }) as LogFn;
}

export const logger: Logger = {
  error: bind('error'),
  warn:  bind('warn'),
  info:  bind('info'),
  http:  bind('http'),
  debug: bind('debug'),
};
