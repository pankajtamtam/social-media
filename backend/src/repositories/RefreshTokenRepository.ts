import { Prisma } from '@prisma/client';
import { prisma } from '../config';

export const RefreshTokenRepository = {
  create(data: Prisma.RefreshTokenCreateInput) {
    return prisma.refreshToken.create({ data });
  },

  findByHash(tokenHash: string) {
    return prisma.refreshToken.findUnique({ where: { tokenHash } });
  },

  /** Mark this token revoked + link to its successor (rotation lineage). */
  rotate(currentId: bigint, replacedById: bigint) {
    return prisma.refreshToken.update({
      where: { id: currentId },
      data: { revokedAt: new Date(), replacedById },
    });
  },

  revoke(id: bigint) {
    return prisma.refreshToken.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
  },

  /** Revoke every still-active token in a family (used when reuse is detected). */
  revokeFamily(familyId: string) {
    return prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  listActiveByUser(userId: bigint) {
    return prisma.refreshToken.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
  },

  deleteExpired() {
    return prisma.refreshToken.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
  },
};
