import * as yup from 'yup';

export const loginSchema = yup.object({
  email:    yup.string().email().lowercase().trim().required(),
  password: yup.string().min(1).required(),
}).strict();

export const forgotSchema = yup.object({
  email: yup.string().email().lowercase().trim().required(),
}).strict();

export const resetSchema = yup.object({
  token: yup.string().required(),
  newPassword: yup.string().min(12).required(),
}).strict();

export const changePasswordSchema = yup.object({
  currentPassword: yup.string().required(),
  newPassword:     yup.string().min(12).required(),
}).strict();
