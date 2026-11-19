import { Router } from 'express';
import { TaskController } from '../controllers/TaskController';
import { requireAuth } from '../middlewares/requireAuth';
import { requireTaskAccess } from '../middlewares/taskAccess';

const router = Router();
const controller = new TaskController();

router.use(requireAuth);
router.get('/', requireTaskAccess('read'), ...controller.list);
router.get('/:id', requireTaskAccess('read'), ...controller.getById);
router.post('/', requireTaskAccess('write'), ...controller.create);
router.put('/:id', requireTaskAccess('write'), ...controller.update);
router.delete('/:id', requireTaskAccess('delete'), ...controller.delete);

export default router;

