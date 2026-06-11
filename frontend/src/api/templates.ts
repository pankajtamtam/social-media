import { api } from './client';
import type { ReplyTemplate } from './types';

export const TemplatesApi = {
  list:   (includeInactive = false) => api.get<ReplyTemplate[]>('/templates', { params: { includeInactive } }).then((r) => r.data),
  create: (body: { name: string; category?: string; body: string; variables?: ReplyTemplate['variables'] }) =>
    api.post<ReplyTemplate>('/templates', body).then((r) => r.data),
  update: (id: number, body: Partial<{ name: string; category: string; body: string; isActive: boolean }>) =>
    api.patch<ReplyTemplate>(`/templates/${id}`, body).then((r) => r.data),
  delete: (id: number) => api.delete(`/templates/${id}`),
};
