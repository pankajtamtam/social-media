import type { RequestHandler } from 'express';
import { AppError } from '../errors';
import type { PermissionCode, RoleName } from '../constants';

/**
 * authorize(...perms) — require ALL listed permissions on the caller.
 * For "any of" semantics, use authorizeAny.
 */
export function authorize(...required: PermissionCode[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw AppError.unauthorized();
    const owned = new Set(req.user.permissions);
    const missing = required.filter((p) => !owned.has(p));
    if (missing.length > 0) {
      throw AppError.forbidden(`Missing permission(s): ${missing.join(', ')}`);
    }
    next();
  };
}

export function authorizeAny(...options: PermissionCode[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw AppError.unauthorized();
    const owned = new Set(req.user.permissions);
    if (options.length > 0 && !options.some((p) => owned.has(p))) {
      throw AppError.forbidden(`Requires one of: ${options.join(', ')}`);
    }
    next();
  };
}

export function requireRole(...roles: RoleName[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw AppError.unauthorized();
    if (!roles.some((r) => req.user!.roles.includes(r))) {
      throw AppError.forbidden(`Requires role: ${roles.join(' or ')}`);
    }
    next();
  };
}
