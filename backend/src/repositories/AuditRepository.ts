import { Prisma } from '@prisma/client';
import { prisma } from '../config';
import { toPrismaSkipTake } from '../utils/pagination';
import type { PageParams } from '../types';

export interface AuditListFilters {
  userId?:     bigint;
  action?:     string;
  entityType?: string;
  entityId?:   bigint;
  from?:       Date;
  to?:         Date;
}

export const AuditRepository = {
  list(filters: AuditListFilters, page: PageParams) {
    const where: Prisma.AuditLogWhereInput = {
      ...(filters.userId     ? { userId: filters.userId } : {}),
      ...(filters.action     ? { action: filters.action } : {}),
      ...(filters.entityType ? { entityType: filters.entityType } : {}),
      ...(filters.entityId   ? { entityId: filters.entityId } : {}),
      ...(filters.from || filters.to ? { createdAt: { gte: filters.from, lte: filters.to } } : {}),
    };
    return prisma.$transaction([
      prisma.auditLog.findMany({
        where, ...toPrismaSkipTake(page), orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } },
      }),
      prisma.auditLog.count({ where }),
    ]);
  },
};

export const ActivityRepository = {
  list(filters: { userId?: bigint; event?: string }, page: PageParams) {
    const where: Prisma.ActivityLogWhereInput = {
      ...(filters.userId ? { userId: filters.userId } : {}),
      ...(filters.event  ? { event:  filters.event  } : {}),
    };
    return prisma.$transaction([
      prisma.activityLog.findMany({
        where, ...toPrismaSkipTake(page), orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, email: true } } },
      }),
      prisma.activityLog.count({ where }),
    ]);
  },
};
