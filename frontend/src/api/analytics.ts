import { api } from './client';
import type { Sentiment } from './types';

export interface DateRange { from?: string; to?: string }

export const AnalyticsApi = {
  mentions:        (r: DateRange = {}) => api.get<Array<{ platformCode: string; platformName: string; count: number }>>('/analytics/mentions', { params: r }).then((r2) => r2.data),
  sentiment:       (r: DateRange = {}) => api.get<Array<{ sentiment: Sentiment; count: number }>>('/analytics/sentiment', { params: r }).then((r2) => r2.data),
  responseTime:    (r: DateRange = {}) => api.get<{ count: number; avgMinutes: number; p50: number; p90: number; p99: number }>('/analytics/response-time', { params: r }).then((r2) => r2.data),
  agentPerf:       (r: DateRange = {}) => api.get<Array<{ userId: string; name: string; email?: string; total: number; resolved: number; resolutionRate: number }>>('/analytics/agent-performance', { params: r }).then((r2) => r2.data),
  resolutionRate:  (r: DateRange = {}) => api.get<{ total: number; resolved: number; rate: number }>('/analytics/resolution-rate', { params: r }).then((r2) => r2.data),
  slaCompliance:   (r: DateRange = {}) => api.get<{ total: number; breaches: number; compliancePercent: number }>('/analytics/sla-compliance', { params: r }).then((r2) => r2.data),
  exportCsvUrl:    (report: string, r: DateRange = {}) => {
    const qs = new URLSearchParams({ report, ...(r.from ? { from: r.from } : {}), ...(r.to ? { to: r.to } : {}) });
    return `${import.meta.env.VITE_API_BASE_URL ?? '/api'}/analytics/export.csv?${qs.toString()}`;
  },
};
