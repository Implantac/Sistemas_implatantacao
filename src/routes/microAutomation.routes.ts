import { Router } from 'express';
import { microAutomationController } from '../controllers/MicroAutomationController';
import { requireAuth } from '../middlewares/requireAuth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(requireAuth);

router.get('/logs', asyncHandler(microAutomationController.getLogs.bind(microAutomationController)));
router.post('/check-inactive-clients', asyncHandler(microAutomationController.checkInactiveClients.bind(microAutomationController)));

export default router;
