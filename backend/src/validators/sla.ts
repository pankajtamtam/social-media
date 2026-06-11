import * as yup from 'yup';

const PRIORITIES = ['CRITICAL','HIGH','MEDIUM','LOW'];

export const createPolicySchema = yup.object({
  name:                 yup.string().trim().min(2).max(120).required(),
  platformId:           yup.number().integer().optional(),
  priority:             yup.string().oneOf(PRIORITIES).required(),
  firstResponseMinutes: yup.number().integer().min(1).required(),
  resolutionMinutes:    yup.number().integer().min(1).required(),
  isActive:             yup.boolean().default(true),
}).strict();

export const updatePolicySchema = yup.object({
  name:                 yup.string().trim().min(2).max(120),
  firstResponseMinutes: yup.number().integer().min(1),
  resolutionMinutes:    yup.number().integer().min(1),
  isActive:             yup.boolean(),
}).strict().noUnknown();
