import { Router } from 'express';
import { AnalyticsController } from '../controllers';
import { authenticate, authorize } from '../middlewares';
import { PERM } from '../constants';

const router = Router();
router.use(authenticate);

router.get('/mentions',          authorize(PERM.ANALYTICS_READ),   AnalyticsController.mentions);
router.get('/sentiment',         authorize(PERM.ANALYTICS_READ),   AnalyticsController.sentiment);
router.get('/response-time',     authorize(PERM.ANALYTICS_READ),   AnalyticsController.responseTime);
router.get('/agent-performance', authorize(PERM.ANALYTICS_READ),   AnalyticsController.agentPerf);
router.get('/resolution-rate',   authorize(PERM.ANALYTICS_READ),   AnalyticsController.resolutionRate);
router.get('/sla-compliance',    authorize(PERM.ANALYTICS_READ),   AnalyticsController.slaCompliance);
router.get('/export.csv',        authorize(PERM.ANALYTICS_EXPORT), AnalyticsController.exportCsv);
router.get('/export.xlsx',       authorize(PERM.ANALYTICS_EXPORT), AnalyticsController.exportXlsx);

export default router;
