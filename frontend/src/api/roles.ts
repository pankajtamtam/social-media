import { api } from './client';

export interface Role {
  id: number;
  name: string;
  description: string | null;
  isSystem: boolean;
  rolePermissions: Array<{ permissionId: number; permission: Permission }>;
}

export interface Permission {
  id: number;
  code: string;
  resource: string;
  action: string;
  description: string | null;
}

export const RolesApi = {
  list:   () => api.get<Role[]>('/roles').then((r) => r.data),
  create: (body: { name: string; description?: string; permissionIds: number[] }) =>
    api.post<Role>('/roles', body).then((r) => r.data),
  update: (id: number, body: Partial<{ name: string; description: string; permissionIds: number[] }>) =>
    api.patch<Role>(`/roles/${id}`, body).then((r) => r.data),
  delete: (id: number) => api.delete(`/roles/${id}`),
};

export const PermissionsApi = {
  list: () => api.get<Permission[]>('/permissions').then((r) => r.data),
};
