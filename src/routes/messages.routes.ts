import { Router } from 'express';
import { MessageController } from '../controllers/MessageController';
import { requireAuth } from '../middlewares/requireAuth';

const router = Router();
const controller = new MessageController();

router.get('/', requireAuth, controller.list);
router.get('/:id', requireAuth, ...controller.getById);
router.post('/', requireAuth, ...controller.create);
router.delete('/:id', requireAuth, ...controller.delete);

export default router;

