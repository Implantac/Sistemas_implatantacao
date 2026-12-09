import { Router } from 'express';
import { VisitController } from '../controllers/VisitController';
import { requireAuth } from '../middlewares/requireAuth';
import { visitManagementAccess } from '../middlewares/visitManagementAccess';

const router = Router();
const controller = new VisitController();

router.use(requireAuth, visitManagementAccess('token'));

router.get('/', requireAuth, controller.list);
router.get('/:id/comments', requireAuth, ...controller.listComments);
router.post('/:id/comments', requireAuth, ...controller.createComment);
router.put('/:id/comments/:commentId', requireAuth, ...controller.updateComment);
router.delete('/:id/comments/:commentId', requireAuth, ...controller.deleteComment);
router.get('/:id/history', requireAuth, ...controller.listHistory);
router.get('/:id', requireAuth, ...controller.getById);
router.post('/', requireAuth, ...controller.create);
router.put('/:id', requireAuth, ...controller.update);
router.delete('/:id', requireAuth, ...controller.delete);

export default router;

