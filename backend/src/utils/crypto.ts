import crypto from 'crypto';
import { env } from '../config';

/** 64 raw bytes → 86-char base64url, no padding. Suitable for opaque tokens. */
export function generateOpaqueToken(): string {
  return crypto.randomBytes(64).toString('base64url');
}

/** 16 raw bytes → 22-char base64url. Used for family/group identifiers. */
export function generateShortId(): string {
  return crypto.randomBytes(16).toString('base64url');
}

/** Hash a token with a pepper for storage. Deterministic for the same secret. */
export function hashToken(token: string): string {
  return crypto.createHmac('sha256', env.refreshTokenPepper).update(token).digest('hex');
}

/** Constant-time string equality. */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}
