import { prisma } from '../config';

/**
 * Generate a human-readable case number of the form ORM-<YYYY>-<6-digit-seq>.
 * Uses the current `cases` count + 1; safe enough for the usual ingest cadence.
 * For very high write rates, replace with a dedicated sequence table.
 */
export async function generateCaseNumber(now: Date = new Date()): Promise<string> {
  const year = now.getFullYear();
  const count = await prisma.case.count();
  return `ORM-${year}-${String(count + 1).padStart(6, '0')}`;
}
