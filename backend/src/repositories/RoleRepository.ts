import { Prisma } from '@prisma/client';
import { prisma } from '../config';

export const RoleRepository = {
  list() {
    return prisma.role.findMany({
      orderBy: { id: 'asc' },
      include: { rolePermissions: { include: { permission: true } } },
    });
  },

  findById(id: number) {
    return prisma.role.findUnique({
      where: { id },
      include: { rolePermissions: { include: { permission: true } } },
    });
  },

  findByName(name: string) {
    return prisma.role.findUnique({ where: { name } });
  },

  create(data: Prisma.RoleCreateInput) {
    return prisma.role.create({ data });
  },

  update(id: number, data: Prisma.RoleUpdateInput) {
    return prisma.role.update({ where: { id }, data });
  },

  delete(id: number) {
    return prisma.role.delete({ where: { id } });
  },

  /** Replace the permission set for a role. */
  async setPermissions(roleId: number, permissionIds: number[]) {
    await prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId } }),
      prisma.rolePermission.createMany({
        data: permissionIds.map((permissionId) => ({ roleId, permissionId })),
      }),
    ]);
  },
};

export const PermissionRepository = {
  list() {
    return prisma.permission.findMany({ orderBy: [{ resource: 'asc' }, { action: 'asc' }] });
  },

  findManyByCode(codes: string[]) {
    return prisma.permission.findMany({ where: { code: { in: codes } } });
  },
};
