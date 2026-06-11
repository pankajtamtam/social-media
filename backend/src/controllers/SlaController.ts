import type { Request, Response } from 'express';
import { SlaService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { jsonSafe } from '../utils/serialize';

export const SlaController = {
  listPolicies: asyncHandler(async (req: Request, res: Response) => {
    const includeInactive = (req.query.includeInactive as string) === 'true';
    res.json(jsonSafe(await SlaService.listPolicies(includeInactive)));
  }),

  createPolicy: asyncHandler(async (req: Request, res: Response) => {
    res.status(201).json(jsonSafe(await SlaService.createPolicy(req.body, req)));
  }),

  updatePolicy: asyncHandler(async (req: Request, res: Response) => {
    res.json(jsonSafe(await SlaService.updatePolicy(Number(req.params.id ?? '0'), req.body, req)));
  }),

  recentEvents: asyncHandler(async (_req: Request, res: Response) => {
    res.json(jsonSafe(await SlaService.recentEvents()));
  }),

  openBreaches: asyncHandler(async (_req: Request, res: Response) => {
    res.json(jsonSafe(await SlaService.openBreaches()));
  }),
};
