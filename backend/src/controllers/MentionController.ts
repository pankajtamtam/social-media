import type { Request, Response } from 'express';
import { MentionService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { jsonSafe } from '../utils/serialize';
import { parsePageParams } from '../utils/pagination';
import { clampDateRange } from '../utils/dates';
import type { Sentiment } from '@prisma/client';

export const MentionController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const page = parsePageParams(req.query);
    const q = req.query as Record<string, string>;
    const { from, to } = clampDateRange(q.from, q.to);
    const data = await MentionService.list({
      search:    q.search,
      platformId: q.platformId ? Number(q.platformId) : undefined,
      sentiment: (q.sentiment as Sentiment) || undefined,
      from, to,
      customerId: q.customerId ? BigInt(q.customerId) : undefined,
      hasCase: q.hasCase === 'true' ? true : q.hasCase === 'false' ? false : undefined,
    }, page);
    res.json(jsonSafe(data));
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const m = await MentionService.get(BigInt(String(req.params.id ?? '0')));
    res.json(jsonSafe(m));
  }),

  promote: asyncHandler(async (req: Request, res: Response) => {
    const c = await MentionService.promote(BigInt(String(req.params.id ?? '0')), req);
    res.status(201).json(jsonSafe(c));
  }),
};
