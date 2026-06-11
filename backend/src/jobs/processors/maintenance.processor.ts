import type { Job } from 'bullmq';
import { prisma, logger } from '../../config';
import { RefreshTokenRepository } from '../../repositories';

/**
 * Periodic maintenance:
 *   - Auto-unlock users whose lockedUntil has passed
 *   - Delete refresh tokens past their expiry
 * Idempotent + cheap; runs every 5 minutes.
 */
export async function maintenanceProcessor(_job: Job): Promise<{ unlocked: number; tokensDeleted: number }> {
  const now = new Date();

  const unlock = await prisma.user.updateMany({
    where: { status: 'LOCKED', lockedUntil: { lt: now } },
    data:  { status: 'ACTIVE', failedLogins: 0, lockedUntil: null },
  });

  const deleted = await RefreshTokenRepository.deleteExpired();

  logger.info({ unlocked: unlock.count, tokensDeleted: deleted.count }, 'maintenance complete');
  return { unlocked: unlock.count, tokensDeleted: deleted.count };
}
