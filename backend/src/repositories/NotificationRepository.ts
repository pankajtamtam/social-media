import { Prisma } from '@prisma/client';
import { prisma } from '../config';
import { toPrismaSkipTake } from '../utils/pagination';
import type { PageParams } from '../types';

export const NotificationRepository = {
  list(userId: bigint, page: PageParams, unreadOnly = false) {
    const where: Prisma.NotificationWhereInput = { userId, ...(unreadOnly ? { readAt: null } : {}) };
    return prisma.$transaction([
      prisma.notification.findMany({ where, ...toPrismaSkipTake(page), orderBy: { createdAt: 'desc' } }),
      prisma.notification.count({ where }),
    ]);
  },

  unreadCount(userId: bigint) {
    return prisma.notification.count({ where: { userId, readAt: null } });
  },

  create(data: Prisma.NotificationCreateInput) {
    return prisma.notification.create({ data });
  },

  markRead(id: bigint, userId: bigint) {
    return prisma.notification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt: new Date() },
    });
  },

  markAllRead(userId: bigint) {
    return prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
  },
};
