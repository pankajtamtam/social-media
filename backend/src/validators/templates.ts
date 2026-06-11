import * as yup from 'yup';

export const createTemplateSchema = yup.object({
  name:      yup.string().trim().min(2).max(120).required(),
  category:  yup.string().trim().max(80).optional(),
  body:      yup.string().trim().min(1).max(20_000).required(),
  variables: yup.array().of(yup.object({
    name:    yup.string().required(),
    label:   yup.string().required(),
    example: yup.string().optional(),
  })).optional(),
}).strict();

export const updateTemplateSchema = yup.object({
  name:      yup.string().trim().min(2).max(120),
  category:  yup.string().trim().max(80),
  body:      yup.string().trim().min(1).max(20_000),
  variables: yup.array().of(yup.object({
    name:    yup.string().required(),
    label:   yup.string().required(),
    example: yup.string().optional(),
  })),
  isActive:  yup.boolean(),
}).strict().noUnknown();
