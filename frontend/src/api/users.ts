import { api } from './client';
import type { CurrentUser, Paged, UserStatus } from './types';

export interface UsersFilters { page?: number; pageSize?: number; search?: string; status?: UserStatus; roleId?: number }

export const UsersApi = {
  list:   (filters: UsersFilters = {}) => api.get<Paged<CurrentUser>>('/users', { params: filters }).then((r) => r.data),
  get:    (id: string) => api.get<CurrentUser>(`/users/${id}`).then((r) => r.data),
  create: (body: { email: string; password: string; firstName: string; lastName: string; status?: UserStatus; roleIds: number[] }) =>
    api.post<CurrentUser>('/users', body).then((r) => r.data),
  update: (id: string, body: Partial<{ firstName: string; lastName: string; phone: string; avatarUrl: string; status: UserStatus }>) =>
    api.patch<CurrentUser>(`/users/${id}`, body).then((r) => r.data),
  disable: (id: string) => api.delete(`/users/${id}`).then((r) => r.data),
  resetPassword: (id: string, newPassword: string) => api.post(`/users/${id}/reset-password`, { newPassword }),
  assignRole: (id: string, roleId: number) => api.post(`/users/${id}/roles`, { roleId }),
  removeRole: (id: string, roleId: number) => api.delete(`/users/${id}/roles/${roleId}`),
  profile:       () => api.get<CurrentUser>('/users/me/profile').then((r) => r.data),
  updateProfile: (body: Partial<{ firstName: string; lastName: string; phone: string; avatarUrl: string }>) =>
    api.patch<CurrentUser>('/users/me/profile', body).then((r) => r.data),
};
