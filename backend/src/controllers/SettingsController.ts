import type { Request, Response } from 'express';
import { SettingsService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { jsonSafe } from '../utils/serialize';

export const SettingsController = {
  list: asyncHandler(async (_req: Request, res: Response) => {
    res.json(jsonSafe(await SettingsService.list()));
  }),

  upsert: asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as { key: string; value: unknown; description?: string };
    const setting = await SettingsService.upsert(body.key, body.value as never, req, body.description);
    res.json(jsonSafe(setting));
  }),
};
