import type { Request } from 'express';
import type { CasePriority } from '@prisma/client';
import { prisma } from '../config';
import { AppError } from '../errors';
import { SlaRepository, CaseRepository, NotificationRepository } from '../repositories';
import { addMinutes, diffMinutes, isPast } from '../utils/dates';
import { writeAudit } from '../middlewares/audit';
import { logger } from '../config';

export const SlaService = {
  listPolicies(includeInactive = false) {
    return SlaRepository.listPolicies(includeInactive);
  },

  async createPolicy(input: { name: string; platformId?: number; priority: CasePriority; firstResponseMinutes: number; resolutionMinutes: number; isActive?: boolean }, req: Request) {
    const created = await SlaRepository.createPolicy({
      name: input.name,
      priority: input.priority,
      firstResponseMinutes: input.firstResponseMinutes,
      resolutionMinutes: input.resolutionMinutes,
      isActive: input.isActive ?? true,
      ...(input.platformId ? { platform: { connect: { id: input.platformId } } } : {}),
    });
    await writeAudit(req, { action: 'sla.policy_created', entityType: 'sla_policy', entityId: created.id, after: input });
    return created;
  },

  async updatePolicy(id: number, input: Partial<{ name: string; firstResponseMinutes: number; resolutionMinutes: number; isActive: boolean }>, req: Request) {
    const updated = await SlaRepository.updatePolicy(id, input);
    await writeAudit(req, { action: 'sla.policy_updated', entityType: 'sla_policy', entityId: id, after: input });
    return updated;
  },

  recentEvents(limit = 100) {
    return SlaRepository.recentEvents(limit);
  },

  openBreaches() {
    return SlaRepository.openBreaches();
  },

  /**
   * Sweep open cases for breached SLA timers. Emits SlaEvent rows + notifications.
   * Idempotent: writes a breach event at most once per (case, type).
   */
  async runSweep(now: Date = new Date()): Promise<{ scanned: number; breaches: number; warnings: number }> {
    const cases = await CaseRepository.findOpenForSlaSweep(now);
    let breaches = 0;
    let warnings = 0;

    for (const c of cases) {
      const events = await prisma.slaEvent.findMany({ where: { caseId: c.id }, select: { type: true } });
      const seen = new Set(events.map((e) => e.type));

      if (isPast(c.slaFirstResponseDueAt, now) && !c.firstResponseAt && !seen.has('FIRST_RESPONSE_BREACH')) {
        await CaseRepository.recordSlaEvent({ case: { connect: { id: c.id } }, type: 'FIRST_RESPONSE_BREACH', details: `Overdue by ${diffMinutes(now, c.slaFirstResponseDueAt!)} minutes` });
        if (c.assignedToId) await notifyBreach(c.assignedToId, c.id, c.caseNumber, 'first_response');
        breaches++;
      }
      if (isPast(c.slaResolutionDueAt, now) && !c.resolvedAt && !seen.has('RESOLUTION_BREACH')) {
        await CaseRepository.recordSlaEvent({ case: { connect: { id: c.id } }, type: 'RESOLUTION_BREACH', details: `Overdue by ${diffMinutes(now, c.slaResolutionDueAt!)} minutes` });
        if (c.assignedToId) await notifyBreach(c.assignedToId, c.id, c.caseNumber, 'resolution');
        breaches++;
      }

      // Warnings at 75% elapsed (configurable)
      if (c.slaFirstResponseDueAt && !c.firstResponseAt) {
        const totalMin = c.slaPolicyId ? (await prisma.slaPolicy.findUnique({ where: { id: c.slaPolicyId } }))?.firstResponseMinutes ?? 0 : 0;
        const startedAt = addMinutes(c.slaFirstResponseDueAt, -totalMin);
        const elapsedRatio = (now.getTime() - startedAt.getTime()) / Math.max(1, c.slaFirstResponseDueAt.getTime() - startedAt.getTime());
        if (elapsedRatio >= 0.75 && elapsedRatio < 1 && c.assignedToId) {
          await NotificationRepository.create({
            user:  { connect: { id: c.assignedToId } },
            type:  'SLA_BREACH_WARNING',
            title: `Case ${c.caseNumber} nearing first-response SLA`,
            data:  { caseId: c.id.toString() },
          });
          warnings++;
        }
      }
    }

    logger.info({ scanned: cases.length, breaches, warnings }, 'sla sweep complete');
    return { scanned: cases.length, breaches, warnings };
  },
};

async function notifyBreach(userId: bigint, caseId: bigint, caseNumber: string, kind: 'first_response' | 'resolution') {
  await NotificationRepository.create({
    user:  { connect: { id: userId } },
    type:  'SLA_BREACHED',
    title: `SLA breached on ${caseNumber} (${kind})`,
    data:  { caseId: caseId.toString(), kind },
  });
}
