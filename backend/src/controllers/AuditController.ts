import type { Request, Response } from 'express';
import { AuditService, ActivityService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { jsonSafe } from '../utils/serialize';
import { parsePageParams } from '../utils/pagination';
import { clampDateRange } from '../utils/dates';

export const AuditController = {
  audit: asyncHandler(async (req: Request, res: Response) => {
    const page = parsePageParams(req.query);
    const q = req.query as Record<string, string>;
    const { from, to } = clampDateRange(q.from, q.to);
    const data = await AuditService.list({
      userId: q.userId ? BigInt(q.userId) : undefined,
      action: q.action,
      entityType: q.entityType,
      entityId: q.entityId ? BigInt(q.entityId) : undefined,
      from, to,
    }, page);
    res.json(jsonSafe(data));
  }),

  activity: asyncHandler(async (req: Request, res: Response) => {
    const page = parsePageParams(req.query);
    const q = req.query as Record<string, string>;
    const data = await ActivityService.list({
      userId: q.userId ? BigInt(q.userId) : undefined,
      event:  q.event,
    }, page);
    res.json(jsonSafe(data));
  }),
};
