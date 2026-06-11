export const ROLE = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN:       'ADMIN',
  SUPERVISOR:  'SUPERVISOR',
  AGENT:       'AGENT',
  READ_ONLY:   'READ_ONLY',
} as const;

export type RoleName = (typeof ROLE)[keyof typeof ROLE];
