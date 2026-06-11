import { PrismaClient } from '@prisma/client';
import { env } from './env';
import { logger } from './logger';

declare global {

  var __prisma: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  global.__prisma ??
  new PrismaClient({
    log: ['warn', 'error'],
    datasources: { db: { url: env.databaseUrl } },
  });

if (!env.isProd) global.__prisma = prisma;

// Prisma 5 removed the `$on('beforeExit')` hook for the library engine.
// Hook into the Node process directly so shutdown is still observable.
process.on('beforeExit', () => {
  logger.info('process beforeExit — Prisma will disconnect');
});

export async function disconnectPrisma(): Promise<void> {
  await prisma.$disconnect();
}
