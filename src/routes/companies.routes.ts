import { Router } from 'express';
import { CompanyController } from '../controllers/CompanyController';
import { requireAuth, requireRole } from '../middlewares/requireAuth';

const router = Router();
const controller = new CompanyController();

router.use(requireAuth);
router.get('/', controller.list);
router.get('/:id', ...controller.getById);
router.post('/', requireRole('admin_saas', 'project_manager'), ...controller.create);
router.put('/:id', requireRole('admin_saas', 'project_manager'), ...controller.update);
router.delete('/:id', requireRole('admin_saas', 'project_manager'), ...controller.delete);

export default router;

