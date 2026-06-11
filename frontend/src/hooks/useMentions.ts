import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MentionsApi, type MentionFilters } from '@/api/mentions';

export function useMentions(filters: MentionFilters = {}) {
  return useQuery({
    queryKey: ['mentions', filters],
    queryFn:  () => MentionsApi.list(filters),
    placeholderData: (prev) => prev,
  });
}

export function useMention(id: string | undefined) {
  return useQuery({ queryKey: ['mention', id], queryFn: () => MentionsApi.get(id!), enabled: !!id });
}

export function usePromoteMention() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => MentionsApi.promote(id),
    onSuccess:  () => {
      qc.invalidateQueries({ queryKey: ['mentions'] });
      qc.invalidateQueries({ queryKey: ['cases'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
