import { Router } from 'express';
import { SlaController } from '../controllers';
import { authenticate, authorize, validate, mutationLimiter } from '../middlewares';
import { PERM } from '../constants';
import { createPolicySchema, updatePolicySchema } from '../validators';

const router = Router();
router.use(authenticate);

router.get  ('/policies',     authorize(PERM.SLA_READ),                                          SlaController.listPolicies);
router.post ('/policies',     authorize(PERM.SLA_MANAGE), mutationLimiter, validate(createPolicySchema), SlaController.createPolicy);
router.patch('/policies/:id', authorize(PERM.SLA_MANAGE), mutationLimiter, validate(updatePolicySchema), SlaController.updatePolicy);
router.get  ('/events',       authorize(PERM.SLA_READ),                                          SlaController.recentEvents);
router.get  ('/breaches',     authorize(PERM.SLA_READ),                                          SlaController.openBreaches);

export default router;
