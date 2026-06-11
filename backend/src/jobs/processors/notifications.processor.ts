import type { Job } from 'bullmq';
import { NotificationRepository } from '../../repositories';
import { logger } from '../../config';
import type { NotificationType } from '@prisma/client';

export interface NotificationJobData {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string;
  data?: Record<string, unknown>;
}

export async function notificationsProcessor(job: Job<NotificationJobData>): Promise<{ id: string }> {
  const created = await NotificationRepository.create({
    user:  { connect: { id: BigInt(job.data.userId) } },
    type:  job.data.type,
    title: job.data.title,
    body:  job.data.body ?? null,
    data:  (job.data.data ?? null) as never,
  });
  logger.debug({ id: created.id.toString(), type: created.type }, 'notification persisted');
  return { id: created.id.toString() };
}
