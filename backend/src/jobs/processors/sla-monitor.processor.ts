import type { Job } from 'bullmq';
import { SlaService } from '../../services';

export async function slaMonitorProcessor(_job: Job): Promise<{ scanned: number; breaches: number; warnings: number }> {
  return SlaService.runSweep();
}
