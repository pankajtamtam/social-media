import { Router } from 'express';
import { SettingsController } from '../controllers';
import { authenticate, authorize, mutationLimiter } from '../middlewares';
import { PERM } from '../constants';

const router = Router();
router.use(authenticate);
router.get  ('/', authorize(PERM.SETTINGS_READ),                  SettingsController.list);
router.patch('/', authorize(PERM.SETTINGS_WRITE), mutationLimiter, SettingsController.upsert);

export default router;
