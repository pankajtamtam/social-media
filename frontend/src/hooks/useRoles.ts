import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RolesApi, PermissionsApi } from '@/api';

export const useRoles       = () => useQuery({ queryKey: ['roles'], queryFn: RolesApi.list });
export const usePermissions = () => useQuery({ queryKey: ['permissions'], queryFn: PermissionsApi.list });

function invalidate(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['roles'] });
}

export function useCreateRole() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: RolesApi.create, onSuccess: () => invalidate(qc) });
}
export function useUpdateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: Parameters<typeof RolesApi.update>[1] }) => RolesApi.update(id, body),
    onSuccess: () => invalidate(qc),
  });
}
export function useDeleteRole() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: RolesApi.delete, onSuccess: () => invalidate(qc) });
}
