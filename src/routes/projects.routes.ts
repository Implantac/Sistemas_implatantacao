import { Router } from 'express';
import { ProjectController } from '../controllers/ProjectController';
import { requireAuth } from '../middlewares/requireAuth';
import { requireGenericProjectAccess } from '../middlewares/projectAccess';
import projectMembershipRoutes from './projectMembership.routes';

const router = Router();
const controller = new ProjectController();

router.use(requireAuth);
router.use(projectMembershipRoutes);
router.get('/', requireGenericProjectAccess('read'), ...controller.list);
router.get('/:id', requireGenericProjectAccess('read'), ...controller.getById);
router.post('/', requireGenericProjectAccess('write'), ...controller.create);
router.put('/:id', requireGenericProjectAccess('write'), ...controller.update);
router.delete('/:id', requireGenericProjectAccess('delete'), ...controller.delete);

export default router;

