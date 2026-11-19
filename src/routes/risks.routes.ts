import { Router } from 'express';
import { RiskController } from '../controllers/RiskController';
import { requireAuth, requireRole } from '../middlewares/requireAuth';

const router = Router();
const controller = new RiskController();

router.use(requireAuth);
router.get('/', controller.list);
router.get('/:id', ...controller.getById);
router.post('/', requireRole('admin_saas', 'project_manager', 'consultant'), ...controller.create);
router.put('/:id', requireRole('admin_saas', 'project_manager', 'consultant'), ...controller.update);
router.delete('/:id', requireRole('admin_saas', 'project_manager'), ...controller.delete);

export default router;

