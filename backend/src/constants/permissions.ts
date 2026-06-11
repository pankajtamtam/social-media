/**
 * Single source of truth for permission codes used across middleware.
 * Codes match the seed catalogue (backend/prisma/seed.ts).
 */
export const PERM = {
  USER_READ:           'user:read',
  USER_CREATE:         'user:create',
  USER_UPDATE:         'user:update',
  USER_DELETE:         'user:delete',
  USER_RESET_PASSWORD: 'user:reset_password',

  ROLE_READ:           'role:read',
  ROLE_MANAGE:         'role:manage',
  PERMISSION_READ:     'permission:read',

  CUSTOMER_READ:       'customer:read',
  CUSTOMER_UPDATE:     'customer:update',

  MENTION_READ:        'mention:read',
  MENTION_PROMOTE:     'mention:promote',

  CASE_READ:           'case:read',
  CASE_UPDATE:         'case:update',
  CASE_ASSIGN:         'case:assign',
  CASE_ESCALATE:       'case:escalate',
  CASE_RESOLVE:        'case:resolve',
  CASE_CLOSE:          'case:close',
  CASE_REOPEN:         'case:reopen',
  CASE_BULK:           'case:bulk',

  NOTE_CREATE:         'note:create',

  REPLY_CREATE:        'reply:create',
  REPLY_SUBMIT:        'reply:submit',
  REPLY_APPROVE:       'reply:approve',
  REPLY_PUBLISH:       'reply:publish',

  TEMPLATE_READ:       'template:read',
  TEMPLATE_MANAGE:     'template:manage',

  SLA_READ:            'sla:read',
  SLA_MANAGE:          'sla:manage',

  ANALYTICS_READ:      'analytics:read',
  ANALYTICS_EXPORT:    'analytics:export',
  DASHBOARD_READ:      'dashboard:read',

  AUDIT_READ:          'audit:read',
  SETTINGS_READ:       'settings:read',
  SETTINGS_WRITE:      'settings:write',
} as const;

export type PermissionCode = (typeof PERM)[keyof typeof PERM];
