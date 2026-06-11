import { Prisma, type User, type UserStatus } from '@prisma/client';
import { prisma } from '../config';
import { toPrismaSkipTake } from '../utils/pagination';
import type { PageParams } from '../types';

export interface UserListFilters {
  search?: string;
  status?: UserStatus;
  roleId?: number;
}

export const UserRepository = {
  findById(id: bigint) {
    return prisma.user.findUnique({
      where: { id },
      include: { userRoles: { include: { role: { include: { rolePermissions: { include: { permission: true } } } } } } },
    });
  },

  findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { userRoles: { include: { role: { include: { rolePermissions: { include: { permission: true } } } } } } },
    });
  },

  list(filters: UserListFilters, page: PageParams) {
    const where: Prisma.UserWhereInput = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.roleId ? { userRoles: { some: { roleId: filters.roleId } } } : {}),
      ...(filters.search
        ? {
            OR: [
              { email:     { contains: filters.search } },
              { firstName: { contains: filters.search } },
              { lastName:  { contains: filters.search } },
            ],
          }
        : {}),
    };
    return prisma.$transaction([
      prisma.user.findMany({
        where,
        ...toPrismaSkipTake(page),
        orderBy: { createdAt: 'desc' },
        include: { userRoles: { include: { role: true } } },
      }),
      prisma.user.count({ where }),
    ]);
  },

  create(data: Prisma.UserCreateInput): Promise<User> {
    return prisma.user.create({ data });
  },

  update(id: bigint, data: Prisma.UserUpdateInput): Promise<User> {
    return prisma.user.update({ where: { id }, data });
  },

  setStatus(id: bigint, status: UserStatus): Promise<User> {
    return prisma.user.update({ where: { id }, data: { status } });
  },

  recordLoginSuccess(id: bigint): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: { lastLoginAt: new Date(), failedLogins: 0, lockedUntil: null },
    });
  },

  recordLoginFailure(id: bigint, lockoutThreshold = 10, lockoutMinutes = 30): Promise<User> {
    return prisma.$transaction(async (tx) => {
      const u = await tx.user.findUniqueOrThrow({ where: { id } });
      const next = (u.failedLogins ?? 0) + 1;
      const shouldLock = next >= lockoutThreshold;
      return tx.user.update({
        where: { id },
        data: {
          failedLogins: next,
          ...(shouldLock
            ? { status: 'LOCKED' as UserStatus, lockedUntil: new Date(Date.now() + lockoutMinutes * 60_000) }
            : {}),
        },
      });
    });
  },

  setPassword(id: bigint, passwordHash: string): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: { passwordHash, passwordChangedAt: new Date() },
    });
  },

  assignRole(userId: bigint, roleId: number, assignedById?: bigint) {
    return prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      update: { assignedById },
      create: { userId, roleId, assignedById },
    });
  },

  removeRole(userId: bigint, roleId: number) {
    return prisma.userRole.delete({ where: { userId_roleId: { userId, roleId } } });
  },
};

export type UserWithRoles = NonNullable<Awaited<ReturnType<typeof UserRepository.findById>>>;
