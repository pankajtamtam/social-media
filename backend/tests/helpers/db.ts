/**
 * Test DB helpers. Requires a real MySQL pointed at by DATABASE_URL (CI uses
 * a service container; locally you can run `docker compose up -d mysql redis`
 * and override DATABASE_URL/REDIS_URL in your shell to a fresh DB).
 */
import { PrismaClient } from '@prisma/client';

let prisma: PrismaClient | null = null;

export function getPrisma(): PrismaClient {
  if (!prisma) prisma = new PrismaClient();
  return prisma;
}

/** Truncate all transactional tables. Order respects FK constraints. */
export async function truncateAll(): Promise<void> {
  const p = getPrisma();
  await p.$transaction([
    p.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 0'),
    p.$executeRawUnsafe('TRUNCATE TABLE audit_logs'),
    p.$executeRawUnsafe('TRUNCATE TABLE activity_logs'),
    p.$executeRawUnsafe('TRUNCATE TABLE notifications'),
    p.$executeRawUnsafe('TRUNCATE TABLE sla_events'),
    p.$executeRawUnsafe('TRUNCATE TABLE case_replies'),
    p.$executeRawUnsafe('TRUNCATE TABLE case_notes'),
    p.$executeRawUnsafe('TRUNCATE TABLE case_assignments'),
    p.$executeRawUnsafe('TRUNCATE TABLE cases'),
    p.$executeRawUnsafe('TRUNCATE TABLE mention_attachments'),
    p.$executeRawUnsafe('TRUNCATE TABLE mentions'),
    p.$executeRawUnsafe('TRUNCATE TABLE customers'),
    p.$executeRawUnsafe('TRUNCATE TABLE refresh_tokens'),
    p.$executeRawUnsafe('TRUNCATE TABLE user_roles'),
    p.$executeRawUnsafe('TRUNCATE TABLE users'),
    p.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 1'),
  ]);
}

export async function disconnect(): Promise<void> {
  if (prisma) await prisma.$disconnect();
  prisma = null;
}
