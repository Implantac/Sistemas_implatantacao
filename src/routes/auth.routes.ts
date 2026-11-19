import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import { requireAuth } from '../middlewares/requireAuth';

const router = Router();
const controller = new AuthController();

router.post('/login', ...controller.login);
router.post('/register', ...controller.register);
router.post('/forgot-password', ...controller.forgotPassword);
router.post('/reset-password', ...controller.resetPassword);
router.get('/me', requireAuth, controller.me);
router.post('/logout', requireAuth, controller.logout);

export default router;

