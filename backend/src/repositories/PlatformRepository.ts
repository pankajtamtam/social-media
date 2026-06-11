import { prisma } from '../config';

export const PlatformRepository = {
  listAll() {
    return prisma.platform.findMany({ orderBy: { id: 'asc' } });
  },
  findByCode(code: string) {
    return prisma.platform.findUnique({ where: { code } });
  },
};
