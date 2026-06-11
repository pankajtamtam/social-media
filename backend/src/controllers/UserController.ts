import type { Request, Response } from 'express';
import { UserService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { jsonSafe } from '../utils/serialize';
import { parsePageParams } from '../utils/pagination';
import type { UserStatus } from '@prisma/client';

export const UserController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const page = parsePageParams(req.query);
    const q = req.query as Record<string, string>;
    const data = await UserService.list({
      search: q.search,
      status: (q.status as UserStatus) || undefined,
      roleId: q.roleId ? Number(q.roleId) : undefined,
    }, page);
    res.json(jsonSafe(data));
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const user = await UserService.get(BigInt(String(req.params.id ?? '0')));
    res.json(jsonSafe(user));
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const user = await UserService.create(req.body, req);
    res.status(201).json(jsonSafe(user));
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const user = await UserService.update(BigInt(String(req.params.id ?? '0')), req.body, req);
    res.json(jsonSafe(user));
  }),

  disable: asyncHandler(async (req: Request, res: Response) => {
    await UserService.disable(BigInt(String(req.params.id ?? '0')), req);
    res.status(204).end();
  }),

  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    await UserService.adminResetPassword(BigInt(String(req.params.id ?? '0')), req.body.newPassword, req);
    res.status(204).end();
  }),

  assignRole: asyncHandler(async (req: Request, res: Response) => {
    await UserService.assignRole(BigInt(String(req.params.id ?? '0')), Number(req.body.roleId), req);
    res.status(204).end();
  }),

  removeRole: asyncHandler(async (req: Request, res: Response) => {
    await UserService.removeRole(BigInt(String(req.params.id ?? '0')), Number(String(req.params.roleId ?? '0')), req);
    res.status(204).end();
  }),

  profile: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) { res.status(401).end(); return; }
    const user = await UserService.get(req.user.id);
    res.json(jsonSafe(user));
  }),

  updateProfile: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) { res.status(401).end(); return; }
    const user = await UserService.update(req.user.id, req.body, req);
    res.json(jsonSafe(user));
  }),
};
