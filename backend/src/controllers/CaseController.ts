import type { Request, Response } from 'express';
import { CaseService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { jsonSafe } from '../utils/serialize';
import { parsePageParams, parseSort } from '../utils/pagination';
import { clampDateRange } from '../utils/dates';
import { CaseRepository } from '../repositories';
import type { CasePriority, CaseStatus } from '@prisma/client';

function csv<T extends string>(v: unknown, allowed: readonly string[]): T[] | undefined {
  if (typeof v !== 'string' || v.length === 0) return undefined;
  const parts = v.split(',').map((s) => s.trim()).filter(Boolean);
  return parts.filter((p) => (allowed as readonly string[]).includes(p)) as T[];
}

export const CaseController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const page = parsePageParams(req.query);
    const sort = parseSort(req.query.sort, CaseRepository.SORTABLE);
    const q = req.query as Record<string, string>;
    const { from, to } = clampDateRange(q.from, q.to);
    const STATUSES   = ['NEW','ASSIGNED','IN_PROGRESS','WAITING_CUSTOMER','RESOLVED','CLOSED'];
    const PRIORITIES = ['CRITICAL','HIGH','MEDIUM','LOW'];

    const data = await CaseService.list({
      statuses:    csv<CaseStatus>(q.status, STATUSES),
      priorities:  csv<CasePriority>(q.priority, PRIORITIES),
      platformIds: q.platformId ? q.platformId.split(',').map(Number).filter((n) => !Number.isNaN(n)) : undefined,
      assignedToId: q.assignedTo === 'unassigned' ? 'unassigned' : q.assignedTo ? BigInt(q.assignedTo) : undefined,
      customerId:   q.customerId ? BigInt(q.customerId) : undefined,
      caseNumber:   q.caseNumber,
      search:       q.search,
      from, to,
      slaAtRisk:    q.slaAtRisk === 'true',
    }, page, sort);
    res.json(jsonSafe(data));
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const c = await CaseService.get(BigInt(String(req.params.id ?? '0')));
    res.json(jsonSafe(c));
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const c = await CaseService.update(BigInt(String(req.params.id ?? '0')), req.body, req);
    res.json(jsonSafe(c));
  }),

  assign: asyncHandler(async (req: Request, res: Response) => {
    const c = await CaseService.assign(BigInt(String(req.params.id ?? '0')), BigInt(req.body.assignedToId), req, req.body.reason);
    res.json(jsonSafe(c));
  }),

  escalate: asyncHandler(async (req: Request, res: Response) => {
    const c = await CaseService.escalate(BigInt(String(req.params.id ?? '0')), req);
    res.json(jsonSafe(c));
  }),

  resolve: asyncHandler(async (req: Request, res: Response) => {
    const c = await CaseService.resolve(BigInt(String(req.params.id ?? '0')), req);
    res.json(jsonSafe(c));
  }),

  close: asyncHandler(async (req: Request, res: Response) => {
    const c = await CaseService.close(BigInt(String(req.params.id ?? '0')), req);
    res.json(jsonSafe(c));
  }),

  reopen: asyncHandler(async (req: Request, res: Response) => {
    const c = await CaseService.reopen(BigInt(String(req.params.id ?? '0')), req);
    res.json(jsonSafe(c));
  }),

  bulk: asyncHandler(async (req: Request, res: Response) => {
    const ids = (req.body.caseIds as string[]).map((s) => BigInt(s));
    const action = req.body.action as { type: 'status' | 'priority' | 'assign'; value: string };
    const value = action.type === 'assign' ? BigInt(action.value) : action.value;
    const results = await CaseService.bulkAction(ids, { type: action.type, value }, req);
    res.json({ results });
  }),

  listNotes: asyncHandler(async (req: Request, res: Response) => {
    const notes = await CaseService.listNotes(BigInt(String(req.params.id ?? '0')));
    res.json(jsonSafe(notes));
  }),

  addNote: asyncHandler(async (req: Request, res: Response) => {
    const note = await CaseService.addNote(BigInt(String(req.params.id ?? '0')), req.body.body, req.body.isInternal !== false, req);
    res.status(201).json(jsonSafe(note));
  }),
};
