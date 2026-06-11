import { api } from './client';
import type { DashboardSummary } from './types';

export const DashboardApi = {
  summary: () => api.get<DashboardSummary>('/dashboard/summary').then((r) => r.data),
};
