import 'express';
import type { RoleName, PermissionCode } from '../constants';

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by request-id middleware. */
    requestId: string;
    /** Set by auth middleware after JWT verification. */
    user?: AuthenticatedUser;
  }
}

export interface AuthenticatedUser {
  id: bigint;
  email: string;
  roles: RoleName[];
  permissions: PermissionCode[];
  jti?: string;
}
