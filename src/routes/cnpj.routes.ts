import { Router } from 'express';
import { CnpjController } from '../controllers/CnpjController';
import { cnpjLimiter } from '../middlewares/rateLimit';

const router = Router();
const controller = new CnpjController();

router.get('/:cnpj', cnpjLimiter, controller.lookup);

export default router;

