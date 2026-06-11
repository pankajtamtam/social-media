import type { Request } from 'express';
import { AppError } from '../errors';
import { RoleRepository, PermissionRepository } from '../repositories';
import { writeAudit } from '../middlewares/audit';

export const RoleService = {
  list() {
    return RoleRepository.list();
  },

  async create(input: { name: string; description?: string; permissionIds: number[] }, req: Request) {
    if (await RoleRepository.findByName(input.name)) throw AppError.conflict('Role name already exists');
    const role = await RoleRepository.create({
      name: input.name,
      description: input.description,
      isSystem: false,
      rolePermissions: { create: input.permissionIds.map((permissionId) => ({ permissionId })) },
    });
    await writeAudit(req, { action: 'role.created', entityType: 'role', entityId: role.id, after: input });
    return RoleRepository.findById(role.id);
  },

  async update(id: number, input: { name?: string; description?: string; permissionIds?: number[] }, req: Request) {
    const role = await RoleRepository.findById(id);
    if (!role) throw AppError.notFound('Role not found');
    if (role.isSystem && input.name) throw AppError.badRequest('System role names cannot be changed');

    const before = { name: role.name, description: role.description, permissionIds: role.rolePermissions.map((rp) => rp.permissionId) };

    await RoleRepository.update(id, { name: input.name, description: input.description });

    if (input.permissionIds) {
      await RoleRepository.setPermissions(id, input.permissionIds);
    }
    const after = await RoleRepository.findById(id);
    await writeAudit(req, { action: 'role.updated', entityType: 'role', entityId: id, before, after });
    return after;
  },

  async delete(id: number, req: Request) {
    const role = await RoleRepository.findById(id);
    if (!role) throw AppError.notFound('Role not found');
    if (role.isSystem) throw AppError.badRequest('System roles cannot be deleted');
    await RoleRepository.delete(id);
    await writeAudit(req, { action: 'role.deleted', entityType: 'role', entityId: id, before: role });
  },
};

export const PermissionService = {
  list() {
    return PermissionRepository.list();
  },
};
