import { Router } from 'express';
import { ExecutiveRadarController } from '../controllers/ExecutiveRadarController';
import { requireAuth } from '../middlewares/requireAuth';

const router = Router();
const controller = new ExecutiveRadarController();

router.use(requireAuth);
router.get('/executive', controller.getRadar);
router.get('/projects/:id', controller.getProjectSnapshot);

export default router;

