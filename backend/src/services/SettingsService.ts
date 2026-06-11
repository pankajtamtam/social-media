import type { Request } from 'express';
import type { Prisma } from '@prisma/client';
import { SettingsRepository } from '../repositories';
import { writeAudit } from '../middlewares/audit';

export const SettingsService = {
  list() {
    return SettingsRepository.listAll();
  },

  get(key: string) {
    return SettingsRepository.get(key);
  },

  async upsert(key: string, value: Prisma.InputJsonValue, req: Request, description?: string) {
    const before = await SettingsRepository.get(key);
    const after  = await SettingsRepository.upsert(key, value, req.user?.id, description);
    await writeAudit(req, { action: 'setting.upserted', entityType: 'setting', entityId: after.id, before, after });
    return after;
  },
};
