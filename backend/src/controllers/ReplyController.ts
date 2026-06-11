import type { Request, Response } from 'express';
import { ReplyService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { jsonSafe } from '../utils/serialize';

export const ReplyController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const replies = await ReplyService.list(BigInt(String(req.params.id ?? '0')));
    res.json(jsonSafe(replies));
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const reply = await ReplyService.create(
      BigInt(String(req.params.id ?? '0')),
      req.body.body,
      req.body.templateId,
      req.body.variables,
      req,
    );
    res.status(201).json(jsonSafe(reply));
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const reply = await ReplyService.update(BigInt(String(req.params.replyId ?? '0')), req.body.body, req);
    res.json(jsonSafe(reply));
  }),

  submit: asyncHandler(async (req: Request, res: Response) => {
    const reply = await ReplyService.submit(BigInt(String(req.params.replyId ?? '0')), req);
    res.json(jsonSafe(reply));
  }),

  approve: asyncHandler(async (req: Request, res: Response) => {
    const reply = await ReplyService.approve(BigInt(String(req.params.replyId ?? '0')), req);
    res.json(jsonSafe(reply));
  }),

  reject: asyncHandler(async (req: Request, res: Response) => {
    const reply = await ReplyService.reject(BigInt(String(req.params.replyId ?? '0')), req.body.reason, req);
    res.json(jsonSafe(reply));
  }),

  publish: asyncHandler(async (req: Request, res: Response) => {
    const reply = await ReplyService.publish(BigInt(String(req.params.replyId ?? '0')), req);
    res.json(jsonSafe(reply));
  }),
};
