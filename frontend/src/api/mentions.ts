import { api } from './client';
import type { Case, Mention, Paged, Sentiment } from './types';

export interface MentionFilters {
  page?: number;
  pageSize?: number;
  platformId?: number;
  sentiment?: Sentiment;
  search?: string;
  from?: string;
  to?: string;
  customerId?: string;
  hasCase?: boolean;
}

export const MentionsApi = {
  list: (filters: MentionFilters = {}) =>
    api.get<Paged<Mention>>('/mentions', { params: filters }).then((r) => r.data),
  get:  (id: string) => api.get<Mention>(`/mentions/${id}`).then((r) => r.data),
  promote: (id: string) => api.post<Case>(`/mentions/${id}/promote`).then((r) => r.data),
};
