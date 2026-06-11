/**
 * Build a signed access token directly without going through /auth/login.
 * Useful for integration tests that focus on a specific endpoint's RBAC.
 */
import { signAccessToken } from '../../src/utils/jwt';
import type { PermissionCode, RoleName } from '../../src/constants';

interface TokenOptions {
  sub?:         string;
  email?:       string;
  roles?:       RoleName[];
  permissions?: PermissionCode[];
}

export function bearerFor(opts: TokenOptions = {}): string {
  const token = signAccessToken({
    sub:         opts.sub ?? '1',
    email:       opts.email ?? 'test@orm.local',
    roles:       opts.roles ?? ['SUPER_ADMIN'],
    permissions: opts.permissions ?? ['case:read', 'case:update'],
  });
  return `Bearer ${token}`;
}
