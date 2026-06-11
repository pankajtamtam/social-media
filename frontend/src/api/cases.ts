import { api } from './client';
import type { Case, CaseNote, CaseReply, CaseStatus, CasePriority, Paged } from './types';

export interface CaseFilters {
  page?: number;
  pageSize?: number;
  status?: CaseStatus[];
  priority?: CasePriority[];
  platformId?: number[];
  assignedTo?: string | 'unassigned';
  customerId?: string;
  search?: string;
  from?: string;
  to?: string;
  slaAtRisk?: boolean;
  sort?: string;
}

function toParams(f: CaseFilters): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(f)) {
    if (v === undefined || v === null || v === '') continue;
    out[k] = Array.isArray(v) ? v.join(',') : v;
  }
  return out;
}

export const CasesApi = {
  list:    (filters: CaseFilters = {}) =>
    api.get<Paged<Case>>('/cases', { params: toParams(filters) }).then((r) => r.data),
  get:     (id: string) => api.get<Case>(`/cases/${id}`).then((r) => r.data),

  update:  (id: string, body: { status?: CaseStatus; priority?: CasePriority }) =>
    api.patch<Case>(`/cases/${id}`, body).then((r) => r.data),

  assign:  (id: string, assignedToId: string, reason?: string) =>
    api.post<Case>(`/cases/${id}/assign`, { assignedToId, reason }).then((r) => r.data),

  escalate: (id: string) => api.post<Case>(`/cases/${id}/escalate`).then((r) => r.data),
  resolve:  (id: string) => api.post<Case>(`/cases/${id}/resolve`).then((r) => r.data),
  close:    (id: string) => api.post<Case>(`/cases/${id}/close`).then((r) => r.data),
  reopen:   (id: string) => api.post<Case>(`/cases/${id}/reopen`).then((r) => r.data),

  bulk: (caseIds: string[], action: { type: 'status' | 'priority' | 'assign'; value: string }) =>
    api.post<{ results: Array<{ id: string; ok: boolean; error?: string }> }>(
      '/cases/bulk-action', { caseIds, action },
    ).then((r) => r.data),

  // Notes
  listNotes: (id: string) => api.get<CaseNote[]>(`/cases/${id}/notes`).then((r) => r.data),
  addNote:   (id: string, body: string, isInternal = true) =>
    api.post<CaseNote>(`/cases/${id}/notes`, { body, isInternal }).then((r) => r.data),

  // Replies
  listReplies: (id: string) => api.get<CaseReply[]>(`/cases/${id}/replies`).then((r) => r.data),
  createReply: (id: string, body: string, templateId?: number, variables?: Record<string, string>) =>
    api.post<CaseReply>(`/cases/${id}/replies`, { body, templateId, variables }).then((r) => r.data),
  updateReply: (id: string, replyId: string, body: string) =>
    api.patch<CaseReply>(`/cases/${id}/replies/${replyId}`, { body }).then((r) => r.data),
  submitReply:  (id: string, replyId: string) => api.post<CaseReply>(`/cases/${id}/replies/${replyId}/submit`).then((r) => r.data),
  approveReply: (id: string, replyId: string) => api.post<CaseReply>(`/cases/${id}/replies/${replyId}/approve`).then((r) => r.data),
  rejectReply:  (id: string, replyId: string, reason: string) =>
    api.post<CaseReply>(`/cases/${id}/replies/${replyId}/reject`, { reason }).then((r) => r.data),
  publishReply: (id: string, replyId: string) => api.post<CaseReply>(`/cases/${id}/replies/${replyId}/publish`).then((r) => r.data),
};
