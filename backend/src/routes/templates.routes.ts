import { Router } from 'express';
import { TemplateController } from '../controllers';
import { authenticate, authorize, validate, mutationLimiter } from '../middlewares';
import { PERM } from '../constants';
import { createTemplateSchema, updateTemplateSchema } from '../validators';

const router = Router();
router.use(authenticate);

router.get   ('/',     authorize(PERM.TEMPLATE_READ),                                          TemplateController.list);
router.post  ('/',     authorize(PERM.TEMPLATE_MANAGE), mutationLimiter, validate(createTemplateSchema), TemplateController.create);
router.patch ('/:id',  authorize(PERM.TEMPLATE_MANAGE), mutationLimiter, validate(updateTemplateSchema), TemplateController.update);
router.delete('/:id',  authorize(PERM.TEMPLATE_MANAGE), mutationLimiter,                                TemplateController.delete);

export default router;
