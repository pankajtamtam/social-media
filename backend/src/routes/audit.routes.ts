import { Router } from 'express';
import { AuditController } from '../controllers';
import { authenticate, authorize } from '../middlewares';
import { PERM } from '../constants';

// Auth/authorize applied per-route (not via router.use) because this router
// is mounted at "/" inside buildRouter — router.use() middleware leaks to
// sibling routers like /health, causing public endpoints to require a token.
const router = Router();
router.get('/audit-logs',    authenticate, authorize(PERM.AUDIT_READ), AuditController.audit);
router.get('/activity-logs', authenticate, authorize(PERM.AUDIT_READ), AuditController.activity);

export default router;
