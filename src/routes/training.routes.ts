import { Router } from 'express';
import { TrainingModuleController } from '../controllers/TrainingModuleController';
import { requireAuth } from '../middlewares/requireAuth';
import { requireTrainingAccess } from '../middlewares/trainingAccess';

const router = Router();
const controller = new TrainingModuleController();

router.get('/', requireAuth, requireTrainingAccess('read'), ...controller.list);
router.get('/:id', requireAuth, requireTrainingAccess('read'), ...controller.getById);
router.post('/', requireAuth, requireTrainingAccess('write'), ...controller.create);
router.put('/:id', requireAuth, requireTrainingAccess('write'), ...controller.update);
router.delete('/:id', requireAuth, requireTrainingAccess('delete'), ...controller.delete);

export default router;

