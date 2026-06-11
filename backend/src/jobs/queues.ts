import { Queue, type QueueOptions, type JobsOptions } from 'bullmq';
import { redisBull } from '../config';

const baseOptions: QueueOptions = {
  connection: redisBull,
  defaultJobOptions: {
    removeOnComplete: { age: 3600, count: 1000 },
    removeOnFail:     { age: 86400 },
    attempts: 3,
    backoff:  { type: 'exponential', delay: 5_000 },
  },
};

export const QUEUE_NAMES = {
  INGEST:        'mentions-ingest',
  SLA_MONITOR:   'sla-monitor',
  NOTIFICATIONS: 'notifications',
  ANALYTICS:     'analytics-rollup',
  MAINTENANCE:   'maintenance',
} as const;

export const ingestQueue        = new Queue(QUEUE_NAMES.INGEST,        baseOptions);
export const slaMonitorQueue    = new Queue(QUEUE_NAMES.SLA_MONITOR,   baseOptions);
export const notificationsQueue = new Queue(QUEUE_NAMES.NOTIFICATIONS, baseOptions);
export const analyticsQueue     = new Queue(QUEUE_NAMES.ANALYTICS,     baseOptions);
export const maintenanceQueue   = new Queue(QUEUE_NAMES.MAINTENANCE,   baseOptions);

export const defaultJobOptions: JobsOptions = baseOptions.defaultJobOptions!;
