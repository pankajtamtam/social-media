import { AppError } from '../errors';
import { NotificationRepository } from '../repositories';
import { paged } from '../utils/pagination';
import type { PageParams } from '../types';

export const NotificationService = {
  list(userId: bigint, page: PageParams, unreadOnly = false) {
    return NotificationRepository.list(userId, page, unreadOnly).then(([rows, total]) => paged(rows, total, page));
  },

  unreadCount(userId: bigint) {
    return NotificationRepository.unreadCount(userId);
  },

  async markRead(id: bigint, userId: bigint) {
    const res = await NotificationRepository.markRead(id, userId);
    if (res.count === 0) throw AppError.notFound('Notification not found or already read');
  },

  markAllRead(userId: bigint) {
    return NotificationRepository.markAllRead(userId);
  },
};
