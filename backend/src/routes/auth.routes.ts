import { Router } from 'express';
import { AuthController } from '../controllers';
import { authenticate, validate, loginLimiter, mutationLimiter } from '../middlewares';
import { loginSchema, forgotSchema, resetSchema, changePasswordSchema } from '../validators';

const router = Router();

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Issue access + refresh tokens
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:    { type: string, format: email }
 *               password: { type: string }
 *     responses:
 *       '200': { description: OK }
 *       '401': { description: Invalid credentials }
 */
router.post('/login',           loginLimiter,    validate(loginSchema),          AuthController.login);
router.post('/refresh',         mutationLimiter,                                 AuthController.refresh);
router.post('/logout',          authenticate,                                    AuthController.logout);
router.post('/forgot-password', mutationLimiter, validate(forgotSchema),         AuthController.forgotPassword);
router.post('/reset-password',  mutationLimiter, validate(resetSchema),          AuthController.resetPassword);
router.post('/change-password', authenticate,    validate(changePasswordSchema), AuthController.changePassword);
router.get('/me',               authenticate,                                    AuthController.me);
router.get('/sessions',         authenticate,                                    AuthController.listSessions);
router.delete('/sessions/:id',  authenticate,                                    AuthController.revokeSession);

export default router;
