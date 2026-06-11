import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { TemplatesApi } from '@/api';

export function useTemplates(includeInactive = false) {
  return useQuery({ queryKey: ['templates', includeInactive], queryFn: () => TemplatesApi.list(includeInactive) });
}

function invalidate(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['templates'] });
}

export function useCreateTemplate() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: TemplatesApi.create, onSuccess: () => invalidate(qc) });
}
export function useUpdateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: Parameters<typeof TemplatesApi.update>[1] }) => TemplatesApi.update(id, body),
    onSuccess: () => invalidate(qc),
  });
}
export function useDeleteTemplate() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: TemplatesApi.delete, onSuccess: () => invalidate(qc) });
}
