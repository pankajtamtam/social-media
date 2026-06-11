import type { Request, Response } from 'express';
import { RoleService, PermissionService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { jsonSafe } from '../utils/serialize';

export const RoleController = {
  list: asyncHandler(async (_req: Request, res: Response) => {
    res.json(jsonSafe(await RoleService.list()));
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const role = await RoleService.create(req.body, req);
    res.status(201).json(jsonSafe(role));
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const role = await RoleService.update(Number(req.params.id ?? '0'), req.body, req);
    res.json(jsonSafe(role));
  }),

  delete: asyncHandler(async (req: Request, res: Response) => {
    await RoleService.delete(Number(req.params.id ?? '0'), req);
    res.status(204).end();
  }),
};

export const PermissionController = {
  list: asyncHandler(async (_req: Request, res: Response) => {
    res.json(jsonSafe(await PermissionService.list()));
  }),
};
