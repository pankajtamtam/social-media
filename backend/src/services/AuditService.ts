import { AuditRepository, ActivityRepository } from '../repositories';
import { paged } from '../utils/pagination';
import type { PageParams } from '../types';

export const AuditService = {
  list(filters: Parameters<typeof AuditRepository.list>[0], page: PageParams) {
    return AuditRepository.list(filters, page).then(([rows, total]) => paged(rows, total, page));
  },
};

export const ActivityService = {
  list(filters: Parameters<typeof ActivityRepository.list>[0], page: PageParams) {
    return ActivityRepository.list(filters, page).then(([rows, total]) => paged(rows, total, page));
  },
};
