import * as yup from 'yup';

export const createRoleSchema = yup.object({
  name:          yup.string().trim().min(2).max(50).matches(/^[A-Z0-9_]+$/, 'name must be UPPER_SNAKE_CASE').required(),
  description:   yup.string().max(255).optional(),
  permissionIds: yup.array().of(yup.number().integer().required()).min(0).required(),
}).strict();

export const updateRoleSchema = yup.object({
  name:          yup.string().trim().min(2).max(50).matches(/^[A-Z0-9_]+$/),
  description:   yup.string().max(255),
  permissionIds: yup.array().of(yup.number().integer().required()).min(0),
}).strict().noUnknown();
