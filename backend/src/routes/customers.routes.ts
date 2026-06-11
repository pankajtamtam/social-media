import { Router } from 'express';
import { CustomerController } from '../controllers';
import { authenticate, authorize, mutationLimiter } from '../middlewares';
import { PERM } from '../constants';

const router = Router();
router.use(authenticate);

router.get  ('/',    authorize(PERM.CUSTOMER_READ),                       CustomerController.list);
router.get  ('/:id', authorize(PERM.CUSTOMER_READ),                       CustomerController.get);
router.patch('/:id', authorize(PERM.CUSTOMER_UPDATE), mutationLimiter,     CustomerController.update);

export default router;
