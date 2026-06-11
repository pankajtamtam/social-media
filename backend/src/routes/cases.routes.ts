import { Router } from 'express';
import { CaseController, ReplyController } from '../controllers';
import { authenticate, authorize, validate, mutationLimiter } from '../middlewares';
import { PERM } from '../constants';
import { updateCaseSchema, assignCaseSchema, bulkActionSchema, createNoteSchema, createReplySchema, updateReplySchema, rejectReplySchema } from '../validators';

const router = Router();
router.use(authenticate);

// --- Cases -----------------------------------------------------------------
router.get  ('/',                  authorize(PERM.CASE_READ),                                    CaseController.list);
router.post ('/bulk-action',       authorize(PERM.CASE_BULK), mutationLimiter, validate(bulkActionSchema), CaseController.bulk);
router.get  ('/:id',               authorize(PERM.CASE_READ),                                    CaseController.get);
router.patch('/:id',               authorize(PERM.CASE_UPDATE), mutationLimiter, validate(updateCaseSchema), CaseController.update);
router.post ('/:id/assign',        authorize(PERM.CASE_ASSIGN), mutationLimiter, validate(assignCaseSchema), CaseController.assign);
router.post ('/:id/escalate',      authorize(PERM.CASE_ESCALATE), mutationLimiter,                CaseController.escalate);
router.post ('/:id/resolve',       authorize(PERM.CASE_RESOLVE),  mutationLimiter,                CaseController.resolve);
router.post ('/:id/close',         authorize(PERM.CASE_CLOSE),    mutationLimiter,                CaseController.close);
router.post ('/:id/reopen',        authorize(PERM.CASE_REOPEN),   mutationLimiter,                CaseController.reopen);

// --- Notes -----------------------------------------------------------------
router.get  ('/:id/notes',         authorize(PERM.CASE_READ),                                    CaseController.listNotes);
router.post ('/:id/notes',         authorize(PERM.NOTE_CREATE),  mutationLimiter, validate(createNoteSchema), CaseController.addNote);

// --- Replies ---------------------------------------------------------------
router.get  ('/:id/replies',                          authorize(PERM.CASE_READ),                                       ReplyController.list);
router.post ('/:id/replies',                          authorize(PERM.REPLY_CREATE),  mutationLimiter, validate(createReplySchema), ReplyController.create);
router.patch('/:id/replies/:replyId',                 authorize(PERM.REPLY_CREATE),  mutationLimiter, validate(updateReplySchema), ReplyController.update);
router.post ('/:id/replies/:replyId/submit',          authorize(PERM.REPLY_SUBMIT),  mutationLimiter,                  ReplyController.submit);
router.post ('/:id/replies/:replyId/approve',         authorize(PERM.REPLY_APPROVE), mutationLimiter,                  ReplyController.approve);
router.post ('/:id/replies/:replyId/reject',          authorize(PERM.REPLY_APPROVE), mutationLimiter, validate(rejectReplySchema), ReplyController.reject);
router.post ('/:id/replies/:replyId/publish',         authorize(PERM.REPLY_PUBLISH), mutationLimiter,                  ReplyController.publish);

export default router;
