import { Router } from 'express';
import { HealthController } from '../controllers';

const router = Router();
router.get('/health',  HealthController.health);
router.get('/ready',   HealthController.ready);
router.get('/version', HealthController.version);

export default router;
