import { useQuery } from '@tanstack/react-query';
import { DashboardApi } from '@/api';

export function useDashboardSummary() {
  return useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn:  DashboardApi.summary,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}
