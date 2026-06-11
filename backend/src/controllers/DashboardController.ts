import type { Request, Response } from 'express';
import { DashboardService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { jsonSafe } from '../utils/serialize';

export const DashboardController = {
  summary: asyncHandler(async (_req: Request, res: Response) => {
    res.json(jsonSafe(await DashboardService.summary()));
  }),
};
