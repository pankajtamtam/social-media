import type { Request, Response } from 'express';
import { CustomerService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { jsonSafe } from '../utils/serialize';
import { parsePageParams } from '../utils/pagination';

export const CustomerController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const page = parsePageParams(req.query);
    const q = req.query as Record<string, string>;
    const data = await CustomerService.list({
      search: q.search,
      platformId: q.platformId ? Number(q.platformId) : undefined,
    }, page);
    res.json(jsonSafe(data));
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const c = await CustomerService.get(BigInt(String(req.params.id ?? '0')));
    res.json(jsonSafe(c));
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const c = await CustomerService.update(BigInt(String(req.params.id ?? '0')), req.body, req);
    res.json(jsonSafe(c));
  }),
};
