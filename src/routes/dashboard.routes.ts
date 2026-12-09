import { Router } from 'express';
import { DashboardController } from '../controllers/DashboardController';
import { requireAuth } from '../middlewares/requireAuth';

const router = Router();
const controller = new DashboardController();

router.get('/', requireAuth, controller.getSummary);

export default router;

