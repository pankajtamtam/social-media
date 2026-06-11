import { Prisma, type CasePriority, type CaseStatus } from '@prisma/client';
import { prisma } from '../config';
import { toPrismaSkipTake } from '../utils/pagination';
import type { PageParams, SortField } from '../types';

export interface CaseListFilters {
  search?:      string;
  statuses?:    CaseStatus[];
  priorities?:  CasePriority[];
  platformIds?: number[];
  assignedToId?: bigint | 'unassigned';
  from?:        Date;
  to?:          Date;
  customerId?:  bigint;
  caseNumber?:  string;
  slaAtRisk?:   boolean;
}

const SORTABLE = ['createdAt', 'updatedAt', 'priority', 'status', 'slaFirstResponseDueAt', 'slaResolutionDueAt'] as const;
type Sortable = (typeof SORTABLE)[number];

export const CaseRepository = {
  SORTABLE,

  findById(id: bigint) {
    return prisma.case.findUnique({
      where: { id },
      include: {
        platform:   true,
        customer:   true,
        assignedTo: { select: { id: true, email: true, firstName: true, lastName: true } },
        createdBy:  { select: { id: true, email: true, firstName: true, lastName: true } },
        slaPolicy:  true,
        mention:    { include: { attachments: true } },
        slaEvents:  { orderBy: { occurredAt: 'desc' }, take: 25 },
      },
    });
  },

  findByNumber(caseNumber: string) {
    return prisma.case.findUnique({ where: { caseNumber } });
  },

  create(data: Prisma.CaseCreateInput) {
    return prisma.case.create({ data });
  },

  update(id: bigint, data: Prisma.CaseUpdateInput) {
    return prisma.case.update({ where: { id }, data });
  },

  list(filters: CaseListFilters, page: PageParams, sort: SortField[] = []) {
    const where = buildWhere(filters);
    const orderBy = (sort.length ? sort : [{ field: 'createdAt', direction: 'desc' as const }])
      .filter((s) => (SORTABLE as readonly string[]).includes(s.field))
      .map((s) => ({ [s.field as Sortable]: s.direction } as Prisma.CaseOrderByWithRelationInput));

    return prisma.$transaction([
      prisma.case.findMany({
        where, ...toPrismaSkipTake(page), orderBy,
        include: {
          platform: true,
          customer: { select: { id: true, handle: true, displayName: true, avatarUrl: true } },
          assignedTo: { select: { id: true, email: true, firstName: true, lastName: true } },
          mention: { select: { id: true, content: true, sentiment: true, postedAt: true } },
        },
      }),
      prisma.case.count({ where }),
    ]);
  },

  countByStatus(): Promise<Array<{ status: CaseStatus; _count: { _all: number } }>> {
    return prisma.case.groupBy({
      by: ['status'],
      _count: { _all: true },
    }) as unknown as Promise<Array<{ status: CaseStatus; _count: { _all: number } }>>;
  },

  // ----- Assignments -------------------------------------------------------
  recordAssignment(caseId: bigint, assignedToId: bigint, assignedById?: bigint, reason?: string) {
    return prisma.$transaction([
      // Close out any open assignment row
      prisma.caseAssignment.updateMany({
        where: { caseId, unassignedAt: null },
        data: { unassignedAt: new Date() },
      }),
      // Open new assignment row
      prisma.caseAssignment.create({
        data: { caseId, assignedToId, assignedById, reason },
      }),
    ]);
  },

  // ----- Notes -------------------------------------------------------------
  listNotes(caseId: bigint) {
    return prisma.caseNote.findMany({
      where: { caseId },
      orderBy: { createdAt: 'desc' },
      include: { author: { select: { id: true, email: true, firstName: true, lastName: true } } },
    });
  },

  createNote(data: Prisma.CaseNoteCreateInput) {
    return prisma.caseNote.create({ data });
  },

  // ----- SLA events --------------------------------------------------------
  recordSlaEvent(data: Prisma.SlaEventCreateInput) {
    return prisma.slaEvent.create({ data });
  },

  /** Cases due for SLA monitoring evaluation. */
  findOpenForSlaSweep(now: Date = new Date()) {
    return prisma.case.findMany({
      where: {
        status: { in: ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_CUSTOMER'] },
        OR: [
          { slaFirstResponseDueAt: { lt: now }, firstResponseAt: null },
          { slaResolutionDueAt:    { lt: now }, resolvedAt:      null },
        ],
      },
      include: { assignedTo: true, platform: true },
      take: 500,
    });
  },
};

function buildWhere(f: CaseListFilters): Prisma.CaseWhereInput {
  return {
    ...(f.statuses?.length ? { status: { in: f.statuses } } : {}),
    ...(f.priorities?.length ? { priority: { in: f.priorities } } : {}),
    ...(f.platformIds?.length ? { platformId: { in: f.platformIds } } : {}),
    ...(f.customerId ? { customerId: f.customerId } : {}),
    ...(f.caseNumber ? { caseNumber: f.caseNumber } : {}),
    ...(f.assignedToId === 'unassigned'
      ? { assignedToId: null }
      : f.assignedToId
      ? { assignedToId: f.assignedToId }
      : {}),
    ...(f.from || f.to ? { createdAt: { gte: f.from, lte: f.to } } : {}),
    ...(f.search
      ? {
          OR: [
            { caseNumber: { contains: f.search } },
            { mention:    { content: { contains: f.search } } },
            { customer:   { handle:      { contains: f.search } } },
            { customer:   { displayName: { contains: f.search } } },
          ],
        }
      : {}),
    ...(f.slaAtRisk
      ? {
          OR: [
            { slaFirstResponseDueAt: { lt: new Date(Date.now() + 30 * 60_000) }, firstResponseAt: null },
            { slaResolutionDueAt:    { lt: new Date(Date.now() + 60 * 60_000) }, resolvedAt:      null },
          ],
        }
      : {}),
  };
}
