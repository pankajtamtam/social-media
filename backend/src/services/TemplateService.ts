import type { Request } from 'express';
import { AppError } from '../errors';
import { TemplateRepository } from '../repositories';
import { writeAudit } from '../middlewares/audit';
import type { Prisma } from '@prisma/client';

export const TemplateService = {
  list(includeInactive = false) {
    return TemplateRepository.list(includeInactive);
  },

  async create(input: { name: string; category?: string; body: string; variables?: Prisma.InputJsonValue }, req: Request) {
    const created = await TemplateRepository.create({
      name: input.name,
      category: input.category,
      body: input.body,
      variables: input.variables ?? undefined,
      ...(req.user ? { createdBy: { connect: { id: req.user.id } } } : {}),
    });
    await writeAudit(req, { action: 'template.created', entityType: 'template', entityId: created.id, after: input });
    return created;
  },

  async update(id: number, input: { name?: string; category?: string; body?: string; variables?: Prisma.InputJsonValue; isActive?: boolean }, req: Request) {
    const before = await TemplateRepository.findById(id);
    if (!before) throw AppError.notFound('Template not found');
    const updated = await TemplateRepository.update(id, input);
    await writeAudit(req, { action: 'template.updated', entityType: 'template', entityId: id, before, after: updated });
    return updated;
  },

  async disable(id: number, req: Request) {
    const before = await TemplateRepository.findById(id);
    if (!before) throw AppError.notFound('Template not found');
    await TemplateRepository.disable(id);
    await writeAudit(req, { action: 'template.disabled', entityType: 'template', entityId: id });
  },
};
