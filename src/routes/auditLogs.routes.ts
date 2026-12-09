import { Router } from 'express';
import { AuditLogController } from '../controllers/AuditLogController';
import { requireAuth, requirePermission } from '../middlewares/requireAuth';

const router = Router();
const controller = new AuditLogController();

router.get('/', requireAuth, requirePermission('audit:view'), controller.list);

export default router;

