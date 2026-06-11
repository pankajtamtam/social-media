import { Prisma, type ReplyStatus } from '@prisma/client';
import { prisma } from '../config';

export const ReplyRepository = {
  findById(id: bigint) {
    return prisma.caseReply.findUnique({
      where: { id },
      include: {
        author:   { select: { id: true, email: true, firstName: true, lastName: true } },
        approver: { select: { id: true, email: true, firstName: true, lastName: true } },
        template: true,
        case:     { select: { id: true, caseNumber: true, status: true, customerId: true, platformId: true } },
      },
    });
  },

  listByCase(caseId: bigint) {
    return prisma.caseReply.findMany({
      where: { caseId },
      orderBy: { createdAt: 'asc' },
      include: {
        author:   { select: { id: true, email: true, firstName: true, lastName: true } },
        approver: { select: { id: true, email: true, firstName: true, lastName: true } },
        template: true,
      },
    });
  },

  create(data: Prisma.CaseReplyCreateInput) {
    return prisma.caseReply.create({ data });
  },

  update(id: bigint, data: Prisma.CaseReplyUpdateInput) {
    return prisma.caseReply.update({ where: { id }, data });
  },

  transition(id: bigint, status: ReplyStatus, patch: Prisma.CaseReplyUpdateInput = {}) {
    return prisma.caseReply.update({
      where: { id },
      data: { status, ...patch },
    });
  },
};
