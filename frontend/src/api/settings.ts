import { api } from './client';

export interface SystemSetting {
  id: number;
  key: string;
  value: unknown;
  description: string | null;
  updatedAt: string;
}

export const SettingsApi = {
  list:   () => api.get<SystemSetting[]>('/settings').then((r) => r.data),
  upsert: (key: string, value: unknown, description?: string) =>
    api.patch<SystemSetting>('/settings', { key, value, description }).then((r) => r.data),
};
