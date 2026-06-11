import type { Request } from 'express';
import { AppError } from '../errors';
import { UserRepository, RoleRepository, type UserWithRoles } from '../repositories';
import { hashPassword, isPasswordPolicyCompliant } from '../utils/password';
import { paged } from '../utils/pagination';
import { writeAudit } from '../middlewares/audit';
import { toPublicUser } from './AuthService';
import type { PageParams, Paged } from '../types';
import type { PublicUser } from '../dtos/common';
import type { UserStatus } from '@prisma/client';

export interface CreateUserInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  status?: UserStatus;
  roleIds: number[];
}

export interface UpdateUserInput {
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatarUrl?: string;
  status?: UserStatus;
}

export const UserService = {
  async list(filters: { search?: string; status?: UserStatus; roleId?: number }, page: PageParams): Promise<Paged<PublicUser>> {
    const [rows, total] = await UserRepository.list(filters, page);
    const data: PublicUser[] = await Promise.all(rows.map(async (u) => {
      const full = await UserRepository.findById(u.id);
      return toPublicUser(full!);
    }));
    return paged(data, total, page);
  },

  async get(id: bigint): Promise<PublicUser> {
    const u = await UserRepository.findById(id);
    if (!u) throw AppError.notFound('User not found');
    return toPublicUser(u);
  },

  async create(input: CreateUserInput, req: Request): Promise<PublicUser> {
    if (!isPasswordPolicyCompliant(input.password)) {
      throw AppError.validation('Password does not meet complexity policy', [
        { field: 'password', message: 'Min 12 chars with upper, lower, digit, symbol' },
      ]);
    }
    const existing = await UserRepository.findByEmail(input.email);
    if (existing) throw AppError.conflict('Email already in use');

    if (!input.roleIds.length) throw AppError.badRequest('At least one role is required');
    const roles = await Promise.all(input.roleIds.map((rid) => RoleRepository.findById(rid)));
    if (roles.some((r) => !r)) throw AppError.badRequest('One or more role IDs are invalid');

    const created = await UserRepository.create({
      email:        input.email.toLowerCase(),
      passwordHash: await hashPassword(input.password),
      firstName:    input.firstName,
      lastName:     input.lastName,
      status:       input.status ?? 'ACTIVE',
      passwordChangedAt: new Date(),
      userRoles: {
        create: input.roleIds.map((roleId) => ({
          role: { connect: { id: roleId } },
          ...(req.user ? { assignedBy: { connect: { id: req.user.id } } } : {}),
        })),
      },
    });

    const fresh = (await UserRepository.findById(created.id))!;
    await writeAudit(req, { action: 'user.created', entityType: 'user', entityId: created.id, after: redact(fresh) });
    return toPublicUser(fresh);
  },

  async update(id: bigint, input: UpdateUserInput, req: Request): Promise<PublicUser> {
    const before = await UserRepository.findById(id);
    if (!before) throw AppError.notFound('User not found');
    const updated = await UserRepository.update(id, input);
    const fresh = (await UserRepository.findById(updated.id))!;
    await writeAudit(req, { action: 'user.updated', entityType: 'user', entityId: id, before: redact(before), after: redact(fresh) });
    return toPublicUser(fresh);
  },

  async disable(id: bigint, req: Request): Promise<void> {
    const before = await UserRepository.findById(id);
    if (!before) throw AppError.notFound('User not found');
    if (req.user?.id === id) throw AppError.badRequest('You cannot disable your own account');
    await UserRepository.setStatus(id, 'DISABLED');
    await writeAudit(req, { action: 'user.disabled', entityType: 'user', entityId: id, before: redact(before) });
  },

  async adminResetPassword(id: bigint, newPassword: string, req: Request): Promise<void> {
    if (!isPasswordPolicyCompliant(newPassword)) {
      throw AppError.validation('Password does not meet complexity policy');
    }
    const before = await UserRepository.findById(id);
    if (!before) throw AppError.notFound('User not found');
    await UserRepository.setPassword(id, await hashPassword(newPassword));
    await writeAudit(req, { action: 'user.password_reset_by_admin', entityType: 'user', entityId: id });
  },

  async assignRole(userId: bigint, roleId: number, req: Request) {
    const u = await UserRepository.findById(userId);
    if (!u) throw AppError.notFound('User not found');
    const r = await RoleRepository.findById(roleId);
    if (!r) throw AppError.notFound('Role not found');
    await UserRepository.assignRole(userId, roleId, req.user?.id);
    await writeAudit(req, { action: 'user.role_assigned', entityType: 'user', entityId: userId, after: { roleId } });
  },

  async removeRole(userId: bigint, roleId: number, req: Request) {
    const u = await UserRepository.findById(userId);
    if (!u) throw AppError.notFound('User not found');
    if (u.userRoles.length <= 1) throw AppError.badRequest('User must retain at least one role');
    await UserRepository.removeRole(userId, roleId);
    await writeAudit(req, { action: 'user.role_removed', entityType: 'user', entityId: userId, before: { roleId } });
  },
};

function redact(u: UserWithRoles) {
  const { passwordHash: _pw, ...rest } = u;
  void _pw;
  return rest;
}
