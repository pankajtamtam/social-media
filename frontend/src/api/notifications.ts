import { api } from './client';
import type { Notification, Paged } from './types';

export const NotificationsApi = {
  list:        (page = 1, pageSize = 20, unreadOnly = false) =>
    api.get<Paged<Notification> & { unreadCount: number }>('/notifications', { params: { page, pageSize, unreadOnly } }).then((r) => r.data),
  markRead:    (id: string) => api.post(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
};
