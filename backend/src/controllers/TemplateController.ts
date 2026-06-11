import type { Request, Response } from 'express';
import { TemplateService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { jsonSafe } from '../utils/serialize';

export const TemplateController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const includeInactive = (req.query.includeInactive as string) === 'true';
    res.json(jsonSafe(await TemplateService.list(includeInactive)));
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const t = await TemplateService.create(req.body, req);
    res.status(201).json(jsonSafe(t));
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const t = await TemplateService.update(Number(req.params.id ?? '0'), req.body, req);
    res.json(jsonSafe(t));
  }),

  delete: asyncHandler(async (req: Request, res: Response) => {
    await TemplateService.disable(Number(req.params.id ?? '0'), req);
    res.status(204).end();
  }),
};
