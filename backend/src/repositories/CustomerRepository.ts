import { Prisma } from '@prisma/client';
import { prisma } from '../config';
import { toPrismaSkipTake } from '../utils/pagination';
import type { PageParams } from '../types';

export interface CustomerListFilters {
  search?: string;
  platformId?: number;
}

export const CustomerRepository = {
  findById(id: bigint) {
    return prisma.customer.findUnique({ where: { id }, include: { platform: true } });
  },

  findByPlatformExternal(platformId: number, externalId: string) {
    return prisma.customer.findUnique({
      where: { platform_external: { platformId, externalId } },
    });
  },

  upsertFromIngest(platformId: number, data: {
    externalId: string;
    handle?: string;
    displayName?: string;
    avatarUrl?: string;
    email?: string;
    phone?: string;
    language?: string;
    country?: string;
    metadata?: Prisma.InputJsonValue;
  }) {
    return prisma.customer.upsert({
      where:  { platform_external: { platformId, externalId: data.externalId } },
      update: {
        handle: data.handle, displayName: data.displayName, avatarUrl: data.avatarUrl,
        email: data.email, phone: data.phone, language: data.language, country: data.country,
        metadata: data.metadata,
      },
      create: { platformId, ...data },
    });
  },

  update(id: bigint, data: Prisma.CustomerUpdateInput) {
    return prisma.customer.update({ where: { id }, data });
  },

  list(filters: CustomerListFilters, page: PageParams) {
    const where: Prisma.CustomerWhereInput = {
      ...(filters.platformId ? { platformId: filters.platformId } : {}),
      ...(filters.search
        ? {
            OR: [
              { handle:      { contains: filters.search } },
              { displayName: { contains: filters.search } },
              { email:       { contains: filters.search } },
              { phone:       { contains: filters.search } },
            ],
          }
        : {}),
    };
    return prisma.$transaction([
      prisma.customer.findMany({ where, ...toPrismaSkipTake(page), orderBy: { createdAt: 'desc' }, include: { platform: true } }),
      prisma.customer.count({ where }),
    ]);
  },
};
