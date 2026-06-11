import { create } from 'zustand';
import { api, bindAuth } from '@/api/client';
import type { CurrentUser } from '@/api/types';

interface AuthState {
  accessToken: string | null;
  user: CurrentUser | null;
  initialised: boolean;

  setAccessToken: (token: string | null) => void;
  setUser:        (user: CurrentUser | null) => void;

  login:  (email: string, password: string) => Promise<CurrentUser>;
  logout: () => Promise<void>;
  restore: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;

  hasPermission: (perm: string) => boolean;
  hasAnyPermission: (perms: string[]) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  user: null,
  initialised: false,

  setAccessToken: (token) => set({ accessToken: token }),
  setUser:        (user)  => set({ user }),

  login: async (email, password) => {
    const { data } = await api.post<{ accessToken: string; user: CurrentUser }>('/auth/login', { email, password });
    set({ accessToken: data.accessToken, user: data.user });
    return data.user;
  },

  logout: async () => {
    try { await api.post('/auth/logout'); } catch { /* ignore — clear locally */ }
    set({ accessToken: null, user: null });
  },

  /**
   * Bootstrap: try the refresh cookie; if it works we hydrate user + token,
   * otherwise we drop into unauthenticated state cleanly.
   */
  restore: async () => {
    try {
      const r = await api.post<{ accessToken: string; user: CurrentUser }>('/auth/refresh');
      set({ accessToken: r.data.accessToken, user: r.data.user });
    } catch {
      set({ accessToken: null, user: null });
    } finally {
      set({ initialised: true });
    }
  },

  changePassword: async (currentPassword, newPassword) => {
    await api.post('/auth/change-password', { currentPassword, newPassword });
  },

  hasPermission:    (perm)  => !!get().user?.permissions.includes(perm),
  hasAnyPermission: (perms) => !!get().user && perms.some((p) => get().user!.permissions.includes(p)),
}));

// Wire the api client into the store
bindAuth({
  getAccessToken: () => useAuthStore.getState().accessToken,
  setAccessToken: (token) => useAuthStore.setState({ accessToken: token }),
  onUnauthorized: () => useAuthStore.setState({ accessToken: null, user: null }),
});
