import type { Request } from 'express';
import type { CasePriority, CaseStatus } from '@prisma/client';
import { AppError } from '../errors';
import { CaseRepository, NotificationRepository, UserRepository } from '../repositories';
import { paged } from '../utils/pagination';
import { writeAudit } from '../middlewares/audit';
import type { PageParams, SortField } from '../types';

const VALID_TRANSITIONS: Record<CaseStatus, CaseStatus[]> = {
  NEW:              ['ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  ASSIGNED:         ['IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'],
  IN_PROGRESS:      ['WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'],
  WAITING_CUSTOMER: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  RESOLVED:         ['CLOSED', 'IN_PROGRESS'],
  CLOSED:           [],
};

export const CaseService = {
  list(filters: Parameters<typeof CaseRepository.list>[0], page: PageParams, sort: SortField[] = []) {
    return CaseRepository.list(filters, page, sort).then(([rows, total]) => paged(rows, total, page));
  },

  async get(id: bigint) {
    const c = await CaseRepository.findById(id);
    if (!c) throw AppError.notFound('Case not found');
    return c;
  },

  async update(id: bigint, patch: { priority?: CasePriority; status?: CaseStatus }, req: Request) {
    const before = await CaseRepository.findById(id);
    if (!before) throw AppError.notFound('Case not found');

    if (patch.status && patch.status !== before.status) {
      const allowed = VALID_TRANSITIONS[before.status];
      if (!allowed.includes(patch.status)) {
        throw AppError.badRequest(`Cannot transition from ${before.status} to ${patch.status}`);
      }
    }

    const extra: Record<string, Date | null> = {};
    if (patch.status === 'RESOLVED') extra.resolvedAt = new Date();
    if (patch.status === 'CLOSED')   extra.closedAt   = new Date();
    if (patch.status === 'IN_PROGRESS' && before.status === 'RESOLVED') extra.resolvedAt = null;

    const after = await CaseRepository.update(id, { ...patch, ...extra });
    await writeAudit(req, { action: 'case.updated', entityType: 'case', entityId: id,
      before: { status: before.status, priority: before.priority },
      after:  { status: after.status,  priority: after.priority } });
    return CaseRepository.findById(id);
  },

  async assign(caseId: bigint, assignedToId: bigint, req: Request, reason?: string) {
    const before = await CaseRepository.findById(caseId);
    if (!before) throw AppError.notFound('Case not found');
    const target = await UserRepository.findById(assignedToId);
    if (!target || target.status !== 'ACTIVE') throw AppError.badRequest('Target user is not active');

    await CaseRepository.update(caseId, {
      assignedTo: { connect: { id: assignedToId } },
      ...(before.status === 'NEW' ? { status: 'ASSIGNED' as CaseStatus } : {}),
    });
    await CaseRepository.recordAssignment(caseId, assignedToId, req.user?.id, reason);

    await NotificationRepository.create({
      user:  { connect: { id: assignedToId } },
      type:  before.assignedToId ? 'CASE_REASSIGNED' : 'CASE_ASSIGNED',
      title: `Case ${before.caseNumber} assigned to you`,
      body:  reason ?? null,
      data:  { caseId: caseId.toString(), caseNumber: before.caseNumber },
    });

    await writeAudit(req, {
      action: before.assignedToId ? 'case.reassigned' : 'case.assigned',
      entityType: 'case', entityId: caseId,
      before: { assignedToId: before.assignedToId?.toString() },
      after:  { assignedToId: assignedToId.toString(), reason },
    });
    return CaseRepository.findById(caseId);
  },

  async escalate(caseId: bigint, req: Request) {
    const before = await CaseRepository.findById(caseId);
    if (!before) throw AppError.notFound('Case not found');
    const escalation: Record<CasePriority, CasePriority> = { LOW: 'MEDIUM', MEDIUM: 'HIGH', HIGH: 'CRITICAL', CRITICAL: 'CRITICAL' };
    const nextPriority = escalation[before.priority];
    await CaseRepository.update(caseId, { priority: nextPriority });
    await writeAudit(req, { action: 'case.escalated', entityType: 'case', entityId: caseId, before: { priority: before.priority }, after: { priority: nextPriority } });

    if (before.assignedToId) {
      await NotificationRepository.create({
        user:  { connect: { id: before.assignedToId } },
        type:  'CASE_ESCALATED',
        title: `Case ${before.caseNumber} escalated to ${nextPriority}`,
        data:  { caseId: caseId.toString() },
      });
    }
    return CaseRepository.findById(caseId);
  },

  async resolve(caseId: bigint, req: Request) {
    return this.update(caseId, { status: 'RESOLVED' }, req);
  },

  async close(caseId: bigint, req: Request) {
    return this.update(caseId, { status: 'CLOSED' }, req);
  },

  async reopen(caseId: bigint, req: Request) {
    const c = await CaseRepository.findById(caseId);
    if (!c) throw AppError.notFound('Case not found');
    if (c.status !== 'RESOLVED' && c.status !== 'CLOSED') throw AppError.badRequest('Only resolved or closed cases can be reopened');
    return this.update(caseId, { status: 'IN_PROGRESS' }, req);
  },

  async bulkAction(caseIds: bigint[], action: { type: 'status' | 'priority' | 'assign'; value: string | bigint }, req: Request) {
    if (caseIds.length === 0) throw AppError.badRequest('No cases selected');
    if (caseIds.length > 100) throw AppError.badRequest('Bulk actions limited to 100 cases');

    const results: { id: string; ok: boolean; error?: string }[] = [];
    for (const id of caseIds) {
      try {
        if (action.type === 'status')   await this.update(id, { status: action.value as CaseStatus }, req);
        if (action.type === 'priority') await this.update(id, { priority: action.value as CasePriority }, req);
        if (action.type === 'assign')   await this.assign(id, action.value as bigint, req);
        results.push({ id: id.toString(), ok: true });
      } catch (err) {
        results.push({ id: id.toString(), ok: false, error: err instanceof Error ? err.message : 'unknown' });
      }
    }
    return results;
  },

  // Notes
  listNotes(caseId: bigint) {
    return CaseRepository.listNotes(caseId);
  },

  async addNote(caseId: bigint, body: string, isInternal: boolean, req: Request) {
    if (!req.user) throw AppError.unauthorized();
    const c = await CaseRepository.findById(caseId);
    if (!c) throw AppError.notFound('Case not found');
    const note = await CaseRepository.createNote({
      case:   { connect: { id: caseId } },
      author: { connect: { id: req.user.id } },
      body,
      isInternal,
    });
    await writeAudit(req, { action: 'note.created', entityType: 'case_note', entityId: note.id, after: { caseId: caseId.toString() } });
    return note;
  },
};
