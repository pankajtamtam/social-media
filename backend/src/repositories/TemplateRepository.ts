import { Prisma } from '@prisma/client';
import { prisma } from '../config';

export const TemplateRepository = {
  list(includeInactive = false) {
    return prisma.replyTemplate.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  },

  findById(id: number) {
    return prisma.replyTemplate.findUnique({ where: { id } });
  },

  create(data: Prisma.ReplyTemplateCreateInput) {
    return prisma.replyTemplate.create({ data });
  },

  update(id: number, data: Prisma.ReplyTemplateUpdateInput) {
    return prisma.replyTemplate.update({ where: { id }, data });
  },

  /** Soft-disable: keeps history intact. */
  disable(id: number) {
    return prisma.replyTemplate.update({ where: { id }, data: { isActive: false } });
  },
};
