import { api } from './client';
import type { Case, CasePriority, SlaPolicy } from './types';

export interface SlaEvent {
  id: string;
  caseId: string;
  type: 'FIRST_RESPONSE_BREACH' | 'RESOLUTION_BREACH' | 'FIRST_RESPONSE_MET' | 'RESOLUTION_MET';
  occurredAt: string;
  details: string | null;
  case?: { id: string; caseNumber: string; status: string; priority: CasePriority };
}

export const SlaApi = {
  listPolicies: (includeInactive = false) => api.get<SlaPolicy[]>('/sla/policies', { params: { includeInactive } }).then((r) => r.data),
  createPolicy: (body: { name: string; platformId?: number; priority: CasePriority; firstResponseMinutes: number; resolutionMinutes: number; isActive?: boolean }) =>
    api.post<SlaPolicy>('/sla/policies', body).then((r) => r.data),
  updatePolicy: (id: number, body: Partial<{ name: string; firstResponseMinutes: number; resolutionMinutes: number; isActive: boolean }>) =>
    api.patch<SlaPolicy>(`/sla/policies/${id}`, body).then((r) => r.data),
  events:   () => api.get<SlaEvent[]>('/sla/events').then((r) => r.data),
  breaches: () => api.get<Case[]>('/sla/breaches').then((r) => r.data),
};
