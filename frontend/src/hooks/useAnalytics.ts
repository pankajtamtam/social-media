import { useQuery } from '@tanstack/react-query';
import { AnalyticsApi, type DateRange } from '@/api';

export const useAnalyticsMentions       = (r: DateRange = {}) => useQuery({ queryKey: ['analytics', 'mentions', r],       queryFn: () => AnalyticsApi.mentions(r) });
export const useAnalyticsSentiment      = (r: DateRange = {}) => useQuery({ queryKey: ['analytics', 'sentiment', r],      queryFn: () => AnalyticsApi.sentiment(r) });
export const useAnalyticsResponseTime   = (r: DateRange = {}) => useQuery({ queryKey: ['analytics', 'response-time', r],  queryFn: () => AnalyticsApi.responseTime(r) });
export const useAnalyticsAgentPerf      = (r: DateRange = {}) => useQuery({ queryKey: ['analytics', 'agent-perf', r],     queryFn: () => AnalyticsApi.agentPerf(r) });
export const useAnalyticsResolutionRate = (r: DateRange = {}) => useQuery({ queryKey: ['analytics', 'resolution-rate', r],queryFn: () => AnalyticsApi.resolutionRate(r) });
export const useAnalyticsSlaCompliance  = (r: DateRange = {}) => useQuery({ queryKey: ['analytics', 'sla-compliance', r], queryFn: () => AnalyticsApi.slaCompliance(r) });
