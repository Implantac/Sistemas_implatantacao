import { Router } from 'express';
import { FeedbackController } from '../controllers/FeedbackController';
import { requireAuth } from '../middlewares/requireAuth';

const router = Router();
const controller = new FeedbackController();

router.get('/', requireAuth, controller.list);
router.get('/:id', requireAuth, ...controller.getById);
router.post('/', requireAuth, ...controller.create);
router.put('/:id', requireAuth, ...controller.update);
router.delete('/:id', requireAuth, ...controller.delete);

export default router;

