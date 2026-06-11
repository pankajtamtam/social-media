import type { Request, Response } from 'express';
import { NotificationService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { jsonSafe } from '../utils/serialize';
import { parsePageParams } from '../utils/pagination';
import { AppError } from '../errors';

export const NotificationController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw AppError.unauthorized();
    const page = parsePageParams(req.query);
    const unreadOnly = (req.query.unreadOnly as string) === 'true';
    const data = await NotificationService.list(req.user.id, page, unreadOnly);
    const unread = await NotificationService.unreadCount(req.user.id);
    res.json({ ...jsonSafe(data), unreadCount: unread });
  }),

  markRead: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw AppError.unauthorized();
    await NotificationService.markRead(BigInt(String(req.params.id ?? '0')), req.user.id);
    res.status(204).end();
  }),

  markAllRead: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw AppError.unauthorized();
    await NotificationService.markAllRead(req.user.id);
    res.status(204).end();
  }),
};
