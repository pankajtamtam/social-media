import type { RequestHandler } from 'express';
import { AppError } from '../errors';
import { verifyAccessToken } from '../utils/jwt';
import type { RoleName, PermissionCode } from '../constants';

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.header('authorization');
  if (!header || !header.toLowerCase().startsWith('bearer ')) {
    throw AppError.unauthorized('Missing bearer token');
  }
  const token = header.slice(7).trim();
  const payload = verifyAccessToken(token);

  req.user = {
    id:          BigInt(payload.sub),
    email:       payload.email,
    roles:       payload.roles as RoleName[],
    permissions: payload.permissions as PermissionCode[],
    jti:         payload.jti,
  };

  next();
};
