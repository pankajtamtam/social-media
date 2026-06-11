import { Prisma, type CasePriority } from '@prisma/client';
import { prisma } from '../config';

export const SlaRepository = {
  listPolicies(includeInactive = false) {
    return prisma.slaPolicy.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ platformId: 'asc' }, { priority: 'asc' }],
      include: { platform: true },
    });
  },

  findPolicyForCase(platformId: number, priority: CasePriority) {
    return prisma.slaPolicy.findFirst({
      where: { platformId, priority, isActive: true },
      orderBy: { updatedAt: 'desc' },
    });
  },

  createPolicy(data: Prisma.SlaPolicyCreateInput) {
    return prisma.slaPolicy.create({ data });
  },

  updatePolicy(id: number, data: Prisma.SlaPolicyUpdateInput) {
    return prisma.slaPolicy.update({ where: { id }, data });
  },

  recentEvents(limit = 100) {
    return prisma.slaEvent.findMany({
      orderBy: { occurredAt: 'desc' },
      take: limit,
      include: { case: { select: { id: true, caseNumber: true, status: true, priority: true } } },
    });
  },

  openBreaches() {
    return prisma.case.findMany({
      where: {
        status: { in: ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_CUSTOMER'] },
        OR: [
          { slaFirstResponseDueAt: { lt: new Date() }, firstResponseAt: null },
          { slaResolutionDueAt:    { lt: new Date() }, resolvedAt:      null },
        ],
      },
      include: { platform: true, assignedTo: { select: { id: true, email: true, firstName: true, lastName: true } } },
      orderBy: { slaFirstResponseDueAt: 'asc' },
      take: 200,
    });
  },
};
