import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';
import { env } from '../config';
import { AppError } from '../errors';

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  email: string;
  roles: string[];
  permissions: string[];
}

export function signAccessToken(payload: Omit<AccessTokenPayload, 'iat' | 'exp' | 'aud' | 'iss'>): string {
  const opts: SignOptions = {
    expiresIn: env.jwt.accessTtl as SignOptions['expiresIn'],
    issuer:    env.jwt.issuer,
    audience:  env.jwt.audience,
    algorithm: env.jwt.algorithm,
  };
  return jwt.sign(payload, env.jwt.secret, opts);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.jwt.secret, {
      issuer: env.jwt.issuer,
      audience: env.jwt.audience,
      algorithms: [env.jwt.algorithm],
    });
    if (typeof decoded === 'string') throw AppError.unauthorized('Invalid token');
    return decoded as AccessTokenPayload;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw AppError.unauthorized('Invalid or expired token');
  }
}
