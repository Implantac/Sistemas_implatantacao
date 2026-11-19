import { Router } from 'express';
import { NotificationController } from '../controllers/NotificationController';
import { requireAuth } from '../middlewares/requireAuth';

const router = Router();
const controller = new NotificationController();

router.get('/', requireAuth, controller.list);
router.get('/:id', requireAuth, ...controller.getById);
router.post('/', requireAuth, ...controller.create);
router.patch('/:id/read', requireAuth, ...controller.markAsRead);
router.delete('/:id', requireAuth, ...controller.delete);

export default router;

