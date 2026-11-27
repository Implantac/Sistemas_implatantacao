import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import { requireAuth } from '../middlewares/requireAuth';

const router = Router();
const controller = new AuthController();

router.post('/login', ...controller.login);
// Public self-registration previously trusted a caller-supplied role and tenant.
// Keep this disabled until invitation, role assignment and tenant authorization exist.
router.post('/register', (_req, res) => {
  res.status(503).json({ success: false, code: 'REGISTRATION_UNAVAILABLE', message: 'Cadastro público temporariamente indisponível.' });
});
router.post('/forgot-password', ...controller.forgotPassword);
router.post('/reset-password', ...controller.resetPassword);
router.get('/me', requireAuth, controller.me);
router.post('/logout', requireAuth, controller.logout);

export default router;

