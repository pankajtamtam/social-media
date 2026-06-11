import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CasesApi, type CaseFilters } from '@/api/cases';
import type { CasePriority, CaseStatus } from '@/api/types';

export function useCases(filters: CaseFilters = {}) {
  return useQuery({
    queryKey: ['cases', filters],
    queryFn:  () => CasesApi.list(filters),
    placeholderData: (prev) => prev,
    refetchInterval: 30_000,
  });
}

export function useCase(id: string | undefined) {
  return useQuery({
    queryKey: ['case', id],
    queryFn:  () => CasesApi.get(id!),
    enabled:  !!id,
    refetchInterval: 30_000,
  });
}

export function useCaseReplies(id: string | undefined) {
  return useQuery({
    queryKey: ['case', id, 'replies'],
    queryFn:  () => CasesApi.listReplies(id!),
    enabled:  !!id,
  });
}

export function useCaseNotes(id: string | undefined) {
  return useQuery({
    queryKey: ['case', id, 'notes'],
    queryFn:  () => CasesApi.listNotes(id!),
    enabled:  !!id,
  });
}

function invalidateCase(qc: ReturnType<typeof useQueryClient>, id: string) {
  qc.invalidateQueries({ queryKey: ['case', id] });
  qc.invalidateQueries({ queryKey: ['cases'] });
  qc.invalidateQueries({ queryKey: ['dashboard'] });
}

export function useUpdateCase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: { status?: CaseStatus; priority?: CasePriority } }) =>
      CasesApi.update(id, body),
    onSuccess: (_d, vars) => invalidateCase(qc, vars.id),
  });
}

export function useAssignCase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, assignedToId, reason }: { id: string; assignedToId: string; reason?: string }) =>
      CasesApi.assign(id, assignedToId, reason),
    onSuccess: (_d, vars) => invalidateCase(qc, vars.id),
  });
}

export function useEscalateCase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => CasesApi.escalate(id),
    onSuccess:  (_d, id) => invalidateCase(qc, id),
  });
}
export function useResolveCase() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => CasesApi.resolve(id), onSuccess: (_d, id) => invalidateCase(qc, id) });
}
export function useCloseCase() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => CasesApi.close(id), onSuccess: (_d, id) => invalidateCase(qc, id) });
}
export function useReopenCase() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => CasesApi.reopen(id), onSuccess: (_d, id) => invalidateCase(qc, id) });
}

export function useAddNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body, isInternal }: { id: string; body: string; isInternal?: boolean }) =>
      CasesApi.addNote(id, body, isInternal),
    onSuccess: (_d, vars) => { qc.invalidateQueries({ queryKey: ['case', vars.id, 'notes'] }); invalidateCase(qc, vars.id); },
  });
}
