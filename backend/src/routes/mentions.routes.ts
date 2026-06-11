import { Router } from 'express';
import { MentionController } from '../controllers';
import { authenticate, authorize, mutationLimiter } from '../middlewares';
import { PERM } from '../constants';

const router = Router();
router.use(authenticate);

router.get ('/',                authorize(PERM.MENTION_READ),                       MentionController.list);
router.get ('/:id',             authorize(PERM.MENTION_READ),                       MentionController.get);
router.post('/:id/promote',     authorize(PERM.MENTION_PROMOTE), mutationLimiter,    MentionController.promote);

export default router;
