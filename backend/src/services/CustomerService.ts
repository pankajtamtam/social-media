import type { Request } from 'express';
import { AppError } from '../errors';
import { CustomerRepository } from '../repositories';
import { paged } from '../utils/pagination';
import { writeAudit } from '../middlewares/audit';
import type { PageParams } from '../types';

export const CustomerService = {
  list(filters: Parameters<typeof CustomerRepository.list>[0], page: PageParams) {
    return CustomerRepository.list(filters, page).then(([rows, total]) => paged(rows, total, page));
  },

  async get(id: bigint) {
    const c = await CustomerRepository.findById(id);
    if (!c) throw AppError.notFound('Customer not found');
    return c;
  },

  async update(id: bigint, input: { handle?: string; displayName?: string; email?: string; phone?: string; language?: string; country?: string }, req: Request) {
    const before = await CustomerRepository.findById(id);
    if (!before) throw AppError.notFound('Customer not found');
    const after = await CustomerRepository.update(id, input);
    await writeAudit(req, { action: 'customer.updated', entityType: 'customer', entityId: id, before, after });
    return CustomerRepository.findById(id);
  },
};
