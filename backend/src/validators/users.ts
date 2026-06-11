import * as yup from 'yup';

export const createUserSchema = yup.object({
  email:     yup.string().email().lowercase().trim().required(),
  password:  yup.string().min(12).required(),
  firstName: yup.string().trim().min(1).max(100).required(),
  lastName:  yup.string().trim().min(1).max(100).required(),
  status:    yup.string().oneOf(['ACTIVE', 'DISABLED', 'PENDING']).optional(),
  roleIds:   yup.array().of(yup.number().integer().required()).min(1).required(),
}).strict();

export const updateUserSchema = yup.object({
  firstName: yup.string().trim().min(1).max(100),
  lastName:  yup.string().trim().min(1).max(100),
  phone:     yup.string().max(40),
  avatarUrl: yup.string().url().max(500),
  status:    yup.string().oneOf(['ACTIVE', 'DISABLED', 'LOCKED', 'PENDING']),
}).strict().noUnknown();

export const adminResetPasswordSchema = yup.object({
  newPassword: yup.string().min(12).required(),
}).strict();

export const listUsersQuerySchema = yup.object({
  page:     yup.number().integer().min(1).default(1),
  pageSize: yup.number().integer().min(1).max(100).default(20),
  search:   yup.string().trim().max(200),
  status:   yup.string().oneOf(['ACTIVE','DISABLED','LOCKED','PENDING']),
  roleId:   yup.number().integer(),
});
