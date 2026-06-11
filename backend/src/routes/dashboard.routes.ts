import { Router } from 'express';
import { DashboardController } from '../controllers';
import { authenticate, authorize } from '../middlewares';
import { PERM } from '../constants';

const router = Router();
router.use(authenticate);
router.get('/summary', authorize(PERM.DASHBOARD_READ), DashboardController.summary);

export default router;
