import { Router } from 'express';
import { NotificationController } from '../controllers';
import { authenticate, mutationLimiter } from '../middlewares';

const router = Router();
router.use(authenticate);

router.get ('/',                                  NotificationController.list);
router.post('/:id/read',      mutationLimiter,    NotificationController.markRead);
router.post('/read-all',      mutationLimiter,    NotificationController.markAllRead);

export default router;
