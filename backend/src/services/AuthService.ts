import type { Request } from 'express';
import { AppError } from '../errors';
import { env, prisma } from '../config';
import { UserRepository, RefreshTokenRepository, type UserWithRoles } from '../repositories';
import { hashPassword, verifyPassword, isPasswordPolicyCompliant } from '../utils/password';
import { generateOpaqueToken, generateShortId, hashToken } from '../utils/crypto';
import { signAccessToken } from '../utils/jwt';
import { writeActivity, writeAudit } from '../middlewares/audit';
import type { PublicUser } from '../dtos/common';

const REFRESH_TTL_MS = parseDurationMs(env.jwt.refreshTtl, 7 * 24 * 60 * 60_000);

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: PublicUser;
}

export const AuthService = {
  async login(email: string, password: string, req: Request): Promise<LoginResult> {
    const user = await UserRepository.findByEmail(email);
    if (!user) {
      await writeActivity(req, 'login.failed', false, { email, reason: 'no_user' });
      throw AppError.unauthorized('Invalid credentials');
    }

    if (user.status === 'LOCKED' || (user.lockedUntil && user.lockedUntil > new Date())) {
      await writeActivity(req, 'login.locked', false, { email }, user.id);
      throw AppError.locked('Account is locked. Try again later or contact an administrator.');
    }
    if (user.status !== 'ACTIVE') {
      await writeActivity(req, 'login.disabled', false, { email }, user.id);
      throw AppError.unauthorized('Account is not active');
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      await UserRepository.recordLoginFailure(user.id);
      await writeActivity(req, 'login.failed', false, { email, reason: 'bad_password' }, user.id);
      throw AppError.unauthorized('Invalid credentials');
    }

    await UserRepository.recordLoginSuccess(user.id);
    await writeActivity(req, 'login.success', true, undefined, user.id);

    const familyId = generateShortId();
    return issueTokens(user, familyId, req);
  },

  async refresh(rawToken: string, req: Request): Promise<LoginResult> {
    if (!rawToken) throw AppError.unauthorized('Missing refresh token');

    const tokenHash = hashToken(rawToken);
    const record = await RefreshTokenRepository.findByHash(tokenHash);
    if (!record) throw AppError.unauthorized('Invalid refresh token');

    // Reuse detection: token already revoked → revoke whole family.
    if (record.revokedAt) {
      await RefreshTokenRepository.revokeFamily(record.familyId);
      await writeActivity(req, 'refresh.reuse_detected', false, { familyId: record.familyId }, record.userId);
      throw AppError.unauthorized('Token reuse detected — all sessions revoked');
    }

    if (record.expiresAt < new Date()) {
      throw AppError.unauthorized('Refresh token expired');
    }

    const user = await UserRepository.findById(record.userId);
    if (!user || user.status !== 'ACTIVE') {
      await RefreshTokenRepository.revoke(record.id);
      throw AppError.unauthorized('Session no longer valid');
    }

    // Issue replacement token and link rotation lineage.
    const result = await issueTokens(user, record.familyId, req);
    const replacement = await RefreshTokenRepository.findByHash(hashToken(result.refreshToken));
    if (replacement) await RefreshTokenRepository.rotate(record.id, replacement.id);

    await writeActivity(req, 'refresh.success', true, undefined, user.id);
    return result;
  },

  async logout(rawToken: string | undefined, req: Request): Promise<void> {
    if (!rawToken) return;
    const record = await RefreshTokenRepository.findByHash(hashToken(rawToken));
    if (record && !record.revokedAt) {
      await RefreshTokenRepository.revoke(record.id);
      await writeActivity(req, 'logout.success', true, undefined, record.userId);
    }
  },

  async changePassword(userId: bigint, currentPassword: string, newPassword: string, req: Request): Promise<void> {
    if (!isPasswordPolicyCompliant(newPassword)) {
      throw AppError.validation('Password does not meet complexity policy', [
        { field: 'newPassword', message: 'Min 12 chars with upper, lower, digit, symbol' },
      ]);
    }

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const ok = await verifyPassword(currentPassword, user.passwordHash);
    if (!ok) throw AppError.unauthorized('Current password is incorrect');
    if (currentPassword === newPassword) throw AppError.badRequest('New password must differ from current');

    const passwordHash = await hashPassword(newPassword);
    const before = { passwordChangedAt: user.passwordChangedAt };
    const after  = await UserRepository.setPassword(userId, passwordHash);

    await writeAudit(req, { action: 'password.changed', entityType: 'user', entityId: userId, before, after: { passwordChangedAt: after.passwordChangedAt } });
    await writeActivity(req, 'password.changed', true, undefined, userId);
  },

  async listSessions(userId: bigint) {
    return RefreshTokenRepository.listActiveByUser(userId);
  },

  async revokeSession(userId: bigint, sessionId: bigint, req: Request): Promise<void> {
    const record = await prisma.refreshToken.findUnique({ where: { id: sessionId } });
    if (!record || record.userId !== userId) throw AppError.notFound('Session not found');
    if (record.revokedAt) return;
    await RefreshTokenRepository.revoke(record.id);
    await writeActivity(req, 'session.revoked', true, { sessionId: sessionId.toString() }, userId);
  },
};

// ----- helpers -------------------------------------------------------------

async function issueTokens(user: UserWithRoles, familyId: string, req: Request): Promise<LoginResult> {
  const dto = toPublicUser(user);

  const accessToken = signAccessToken({
    sub:         user.id.toString(),
    email:       user.email,
    roles:       dto.roles,
    permissions: dto.permissions,
  });

  const refreshToken = generateOpaqueToken();
  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);

  await RefreshTokenRepository.create({
    user:      { connect: { id: user.id } },
    tokenHash: hashToken(refreshToken),
    familyId,
    expiresAt,
    userAgent: req.header('user-agent')?.slice(0, 500),
    ipAddress: req.ip ?? undefined,
  });

  return { accessToken, refreshToken, refreshExpiresAt: expiresAt, user: dto };
}

export function toPublicUser(user: UserWithRoles): PublicUser {
  const roles = user.userRoles.map((ur) => ur.role.name);
  const permissions = uniq(
    user.userRoles.flatMap((ur) => ur.role.rolePermissions.map((rp) => rp.permission.code)),
  );
  return {
    id:          user.id.toString(),
    email:       user.email,
    firstName:   user.firstName,
    lastName:    user.lastName,
    status:      user.status,
    roles,
    permissions,
    avatarUrl:   user.avatarUrl ?? null,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt:   user.createdAt.toISOString(),
  };
}

function uniq<T>(arr: T[]): T[] { return [...new Set(arr)]; }

function parseDurationMs(input: string, fallback: number): number {
  const m = /^(\d+)\s*(ms|s|m|h|d)?$/i.exec(input.trim());
  if (!m) return fallback;
  const n = Number(m[1]);
  switch ((m[2] ?? 'ms').toLowerCase()) {
    case 'ms': return n;
    case 's':  return n * 1_000;
    case 'm':  return n * 60_000;
    case 'h':  return n * 3_600_000;
    case 'd':  return n * 86_400_000;
    default:   return fallback;
  }
}
