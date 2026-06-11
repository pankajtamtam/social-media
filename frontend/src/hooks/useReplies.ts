import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CasesApi } from '@/api';

function invalidate(qc: ReturnType<typeof useQueryClient>, caseId: string) {
  qc.invalidateQueries({ queryKey: ['case', caseId, 'replies'] });
  qc.invalidateQueries({ queryKey: ['case', caseId] });
  qc.invalidateQueries({ queryKey: ['cases'] });
}

export function useCreateReply() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, body, templateId, variables }: { caseId: string; body: string; templateId?: number; variables?: Record<string, string> }) =>
      CasesApi.createReply(caseId, body, templateId, variables),
    onSuccess: (_d, v) => invalidate(qc, v.caseId),
  });
}
export function useUpdateReply() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, replyId, body }: { caseId: string; replyId: string; body: string }) =>
      CasesApi.updateReply(caseId, replyId, body),
    onSuccess: (_d, v) => invalidate(qc, v.caseId),
  });
}
export function useSubmitReply() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, replyId }: { caseId: string; replyId: string }) => CasesApi.submitReply(caseId, replyId),
    onSuccess: (_d, v) => invalidate(qc, v.caseId),
  });
}
export function useApproveReply() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, replyId }: { caseId: string; replyId: string }) => CasesApi.approveReply(caseId, replyId),
    onSuccess: (_d, v) => invalidate(qc, v.caseId),
  });
}
export function useRejectReply() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, replyId, reason }: { caseId: string; replyId: string; reason: string }) =>
      CasesApi.rejectReply(caseId, replyId, reason),
    onSuccess: (_d, v) => invalidate(qc, v.caseId),
  });
}
export function usePublishReply() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, replyId }: { caseId: string; replyId: string }) => CasesApi.publishReply(caseId, replyId),
    onSuccess: (_d, v) => invalidate(qc, v.caseId),
  });
}
