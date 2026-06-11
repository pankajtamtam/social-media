import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore } from '@/store/auth';
import type { CurrentUser } from '@/api/types';

const sample: CurrentUser = {
  id: '1', email: 'a@b', firstName: 'A', lastName: 'B', status: 'ACTIVE',
  roles: ['AGENT'], permissions: ['case:read', 'case:update'],
  avatarUrl: null, lastLoginAt: null, createdAt: '2026-01-01T00:00:00Z',
};

describe('auth store', () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: null, user: null, initialised: false });
  });

  it('hasPermission reflects current user', () => {
    expect(useAuthStore.getState().hasPermission('case:read')).toBe(false);
    useAuthStore.setState({ user: sample });
    expect(useAuthStore.getState().hasPermission('case:read')).toBe(true);
    expect(useAuthStore.getState().hasPermission('user:create')).toBe(false);
  });

  it('hasAnyPermission returns true when at least one matches', () => {
    useAuthStore.setState({ user: sample });
    expect(useAuthStore.getState().hasAnyPermission(['user:create', 'case:read'])).toBe(true);
    expect(useAuthStore.getState().hasAnyPermission(['user:create', 'settings:write'])).toBe(false);
  });
});
