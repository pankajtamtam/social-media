import * as yup from 'yup';

export const createNoteSchema = yup.object({
  body:       yup.string().trim().min(1).max(10_000).required(),
  isInternal: yup.boolean().default(true),
}).strict();

export const createReplySchema = yup.object({
  body:       yup.string().trim().min(1).max(20_000).required(),
  templateId: yup.number().integer().optional(),
  variables:  yup.object().optional(),
}).strict();

export const updateReplySchema = yup.object({
  body: yup.string().trim().min(1).max(20_000).required(),
}).strict();

export const rejectReplySchema = yup.object({
  reason: yup.string().trim().min(1).max(500).required(),
}).strict();
