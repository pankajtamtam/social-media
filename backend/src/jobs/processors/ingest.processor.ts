import type { Job } from 'bullmq';
import { logger } from '../../config';
import { listConnectors } from '../../connectors';
import { MentionService } from '../../services';

export interface IngestJobData {
  platformCode?: string;
  sinceIso?:     string;
  limit?:        number;
}

export async function ingestProcessor(job: Job<IngestJobData>): Promise<{ created: number; skipped: number; cases: number; perPlatform: Record<string, { created: number; skipped: number; cases: number }> }> {
  const { platformCode, sinceIso, limit } = job.data;
  const since = sinceIso ? new Date(sinceIso) : undefined;
  const connectors = listConnectors().filter((c) => !platformCode || c.platformCode === platformCode);
  const summary: Record<string, { created: number; skipped: number; cases: number }> = {};
  let totalCreated = 0, totalSkipped = 0, totalCases = 0;

  for (const c of connectors) {
    try {
      const mentions = await c.fetchMentions({ since, limit });
      const result = await MentionService.ingest(c.platformCode, mentions);
      summary[c.platformCode] = result;
      totalCreated += result.created; totalSkipped += result.skipped; totalCases += result.cases;
      logger.info({ platform: c.platformCode, ...result }, 'ingest: platform processed');
    } catch (err) {
      logger.error({ err, platform: c.platformCode }, 'ingest: platform failed');
      summary[c.platformCode] = { created: 0, skipped: 0, cases: 0 };
    }
  }

  return { created: totalCreated, skipped: totalSkipped, cases: totalCases, perPlatform: summary };
}
