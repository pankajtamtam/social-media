import { Router } from 'express';
import { RoleController, PermissionController } from '../controllers';
import { authenticate, authorize, validate, mutationLimiter } from '../middlewares';
import { PERM } from '../constants';
import { createRoleSchema, updateRoleSchema } from '../validators';

const router = Router();
router.use(authenticate);

router.get   ('/',     authorize(PERM.ROLE_READ),                                       RoleController.list);
router.post  ('/',     authorize(PERM.ROLE_MANAGE), mutationLimiter, validate(createRoleSchema), RoleController.create);
router.patch ('/:id',  authorize(PERM.ROLE_MANAGE), mutationLimiter, validate(updateRoleSchema), RoleController.update);
router.delete('/:id',  authorize(PERM.ROLE_MANAGE), mutationLimiter,                            RoleController.delete);

export const permissionsRouter = Router();
permissionsRouter.use(authenticate);
permissionsRouter.get('/', authorize(PERM.PERMISSION_READ), PermissionController.list);

export default router;
