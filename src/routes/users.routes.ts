import { Router } from 'express';
import { UserController } from '../controllers/UserController';
import { requireAuth, requireRole } from '../middlewares/requireAuth';
import { requireActiveUserAdmin } from '../middlewares/activeUserAdmin';

const router = Router();
const controller = new UserController();

router.use(requireAuth);
router.get('/', controller.list);
router.get('/:id', ...controller.getById);
// Restrict legacy user mutations until delegated role/permission administration is defined.
router.post('/', requireRole('admin_saas'), requireActiveUserAdmin, ...controller.create);
router.put('/:id', requireRole('admin_saas'), requireActiveUserAdmin, ...controller.update);
router.delete('/:id', requireRole('admin_saas'), requireActiveUserAdmin, ...controller.delete);

export default router;

