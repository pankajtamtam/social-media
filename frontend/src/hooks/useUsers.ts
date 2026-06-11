import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UsersApi, type UsersFilters } from '@/api/users';

export function useUsers(filters: UsersFilters = {}) {
  return useQuery({
    queryKey: ['users', filters],
    queryFn: () => UsersApi.list(filters),
    placeholderData: (prev) => prev,
  });
}

export function useUser(id: string | undefined) {
  return useQuery({ queryKey: ['user', id], queryFn: () => UsersApi.get(id!), enabled: !!id });
}

function invalidate(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['users'] });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: UsersApi.create, onSuccess: () => invalidate(qc) });
}
export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Parameters<typeof UsersApi.update>[1] }) => UsersApi.update(id, body),
    onSuccess: () => invalidate(qc),
  });
}
export function useDisableUser() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: UsersApi.disable, onSuccess: () => invalidate(qc) });
}
