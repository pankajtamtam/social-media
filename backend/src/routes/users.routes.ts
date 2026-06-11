import { Router } from 'express';
import { UserController } from '../controllers';
import { authenticate, authorize, validate, mutationLimiter } from '../middlewares';
import { PERM } from '../constants';
import { createUserSchema, updateUserSchema, adminResetPasswordSchema } from '../validators';

const router = Router();
router.use(authenticate);

router.get   ('/',                authorize(PERM.USER_READ),                              UserController.list);
router.post  ('/',                authorize(PERM.USER_CREATE), mutationLimiter, validate(createUserSchema), UserController.create);
router.get   ('/me/profile',                                                              UserController.profile);
router.patch ('/me/profile',                                                              UserController.updateProfile);
router.get   ('/:id',             authorize(PERM.USER_READ),                              UserController.get);
router.patch ('/:id',             authorize(PERM.USER_UPDATE), mutationLimiter, validate(updateUserSchema), UserController.update);
router.delete('/:id',             authorize(PERM.USER_DELETE), mutationLimiter,            UserController.disable);
router.post  ('/:id/reset-password', authorize(PERM.USER_RESET_PASSWORD), mutationLimiter, validate(adminResetPasswordSchema), UserController.resetPassword);
router.post  ('/:id/roles',       authorize(PERM.ROLE_MANAGE), mutationLimiter,           UserController.assignRole);
router.delete('/:id/roles/:roleId', authorize(PERM.ROLE_MANAGE), mutationLimiter,         UserController.removeRole);

export default router;
