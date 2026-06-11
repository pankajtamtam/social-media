import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NotificationsApi } from '@/api';

export function useNotifications(unreadOnly = false) {
  return useQuery({
    queryKey: ['notifications', unreadOnly],
    queryFn: () => NotificationsApi.list(1, 20, unreadOnly),
    refetchInterval: 30_000,
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: NotificationsApi.markRead, onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: NotificationsApi.markAllRead, onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });
}
