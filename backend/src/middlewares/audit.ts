import { prisma, logger } from '../config';
import type { Request } from 'express';

export interface AuditWrite {
  action:     string;
  entityType: string;
  entityId?:  bigint | number | null;
  before?:    unknown;
  after?:     unknown;
}

/**
 * Write an audit log entry. Failures are logged but never thrown — auditing must
 * not break the user-facing request, but every failure is surfaced.
 */
export async function writeAudit(req: Request | null, entry: AuditWrite): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId:     req?.user?.id ?? null,
        action:     entry.action,
        entityType: entry.entityType,
        entityId:   entry.entityId != null ? BigInt(entry.entityId) : null,
        beforeData: (entry.before ?? null) as never,
        afterData:  (entry.after ?? null) as never,
        ipAddress:  req?.ip ?? null,
        userAgent:  req?.header('user-agent') ?? null,
        requestId:  req?.requestId ?? null,
      },
    });
  } catch (err) {
    logger.error({ err, entry }, 'audit log write failed');
  }
}

export async function writeActivity(
  req: Request | null,
  event: string,
  success = true,
  details?: Record<string, unknown>,
  userId?: bigint | null,
): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId:    userId ?? req?.user?.id ?? null,
        event,
        success,
        ipAddress: req?.ip ?? null,
        userAgent: req?.header('user-agent') ?? null,
        details:   (details ?? null) as never,
      },
    });
  } catch (err) {
    logger.error({ err, event }, 'activity log write failed');
  }
}
