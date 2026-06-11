import dotenv from 'dotenv';

dotenv.config();

function required(key: string, fallback?: string): string {
  const v = process.env[key] ?? fallback;
  if (v === undefined || v === '') throw new Error(`Missing required env var: ${key}`);
  return v;
}

function optional(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

function int(key: string, fallback: number): number {
  const v = process.env[key];
  if (v === undefined || v === '') return fallback;
  const n = Number(v);
  if (Number.isNaN(n)) throw new Error(`Env ${key} must be numeric`);
  return n;
}

function bool(key: string, fallback: boolean): boolean {
  const v = process.env[key];
  if (v === undefined || v === '') return fallback;
  return v === 'true' || v === '1';
}

export const env = {
  nodeEnv:        optional('NODE_ENV', 'development'),
  isProd:         optional('NODE_ENV', 'development') === 'production',
  port:           int('PORT', 4000),

  databaseUrl:    required('DATABASE_URL'),
  redisUrl:       required('REDIS_URL', 'redis://localhost:6379'),

  jwt: {
    secret:       required('JWT_SECRET', 'dev-only-secret-replace-me'),
    algorithm:    optional('JWT_ALGORITHM', 'HS256') as 'HS256' | 'RS256',
    accessTtl:    optional('JWT_ACCESS_TTL', '15m'),
    refreshTtl:   optional('JWT_REFRESH_TTL', '7d'),
    issuer:       optional('JWT_ISSUER', 'orm-platform'),
    audience:     optional('JWT_AUDIENCE', 'orm-platform-api'),
  },

  refreshTokenPepper: required('REFRESH_TOKEN_PEPPER', 'dev-only-pepper'),
  bcryptCost:         int('BCRYPT_COST', 12),
  cookieSecure:       bool('COOKIE_SECURE', false),
  cookieName:         optional('COOKIE_NAME', '__rt'),

  corsOrigins:        optional('CORS_ORIGINS', 'http://localhost:5173')
                        .split(',').map(s => s.trim()).filter(Boolean),

  rateLimit: {
    windowMs: int('RATE_LIMIT_WINDOW_MS', 60_000),
    max:      int('RATE_LIMIT_MAX', 600),
  },

  storage: {
    driver:    optional('STORAGE_DRIVER', 'local') as 'local' | 's3',
    localPath: optional('STORAGE_LOCAL_PATH', './uploads'),
    maxBytes:  int('UPLOAD_MAX_BYTES', 10 * 1024 * 1024),
  },

  log: {
    level:  optional('LOG_LEVEL', 'info'),
    morgan: optional('MORGAN_FORMAT', 'combined'),
  },

  mail: {
    from:    optional('MAIL_FROM', 'ORM Platform <no-reply@localhost>'),
    host:    process.env.SMTP_HOST ?? '',
    port:    int('SMTP_PORT', 587),
    user:    process.env.SMTP_USER ?? '',
    pass:    process.env.SMTP_PASS ?? '',
    secure:  bool('SMTP_SECURE', false),
  },

  connectors: {
    mode:            optional('CONNECTOR_MODE', 'mock') as 'mock' | 'live',
    pollIntervalMs:  int('INGEST_POLL_INTERVAL_MS', 60_000),
  },
};
