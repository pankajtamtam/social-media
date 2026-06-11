import { Prisma } from '@prisma/client';
import { prisma } from '../config';

export const SettingsRepository = {
  listAll() {
    return prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
  },

  get(key: string) {
    return prisma.systemSetting.findUnique({ where: { key } });
  },

  upsert(key: string, value: Prisma.InputJsonValue, updatedById?: bigint, description?: string) {
    return prisma.systemSetting.upsert({
      where:  { key },
      update: { value, updatedById, ...(description ? { description } : {}) },
      create: { key, value, updatedById, description },
    });
  },
};
