import { Prisma, type Sentiment } from '@prisma/client';
import { prisma } from '../config';
import { toPrismaSkipTake } from '../utils/pagination';
import type { PageParams } from '../types';

export interface MentionListFilters {
  search?:     string;
  platformId?: number;
  sentiment?:  Sentiment;
  from?:       Date;
  to?:         Date;
  customerId?: bigint;
  hasCase?:    boolean;
}

const SORTABLE = ['postedAt', 'ingestedAt', 'sentiment'] as const;
type SortField = (typeof SORTABLE)[number];

export const MentionRepository = {
  findById(id: bigint) {
    return prisma.mention.findUnique({
      where: { id },
      include: { customer: true, platform: true, attachments: true, case: true },
    });
  },

  findByPlatformExternal(platformId: number, externalId: string) {
    return prisma.mention.findUnique({
      where: { platform_mention: { platformId, externalId } },
    });
  },

  create(data: Prisma.MentionCreateInput) {
    return prisma.mention.create({ data });
  },

  createAttachment(data: Prisma.MentionAttachmentCreateInput) {
    return prisma.mentionAttachment.create({ data });
  },

  list(filters: MentionListFilters, page: PageParams, sort: SortField = 'postedAt') {
    const where: Prisma.MentionWhereInput = buildWhere(filters);
    return prisma.$transaction([
      prisma.mention.findMany({
        where,
        ...toPrismaSkipTake(page),
        orderBy: { [sort]: 'desc' } as Prisma.MentionOrderByWithRelationInput,
        include: { customer: true, platform: true, attachments: true, case: { select: { id: true, caseNumber: true, status: true } } },
      }),
      prisma.mention.count({ where }),
    ]);
  },
};

function buildWhere(f: MentionListFilters): Prisma.MentionWhereInput {
  return {
    ...(f.platformId ? { platformId: f.platformId } : {}),
    ...(f.sentiment  ? { sentiment:  f.sentiment }  : {}),
    ...(f.customerId ? { customerId: f.customerId } : {}),
    ...(f.from || f.to ? { postedAt: { gte: f.from, lte: f.to } } : {}),
    ...(f.search ? { content: { contains: f.search } } : {}),
    ...(f.hasCase === true ? { case: { isNot: null } } : f.hasCase === false ? { case: { is: null } } : {}),
  };
}
