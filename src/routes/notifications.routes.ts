import { Router } from 'express';
import { NotificationController } from '../controllers/NotificationController';
import { requireAuth } from '../middlewares/requireAuth';
import { notificationAccess } from '../middlewares/notificationAccess';

const router = Router();
const controller = new NotificationController();

router.use(requireAuth, notificationAccess('token'));

router.get('/', requireAuth, controller.list);
router.get('/:id', requireAuth, ...controller.getById);
router.post('/', (_req,res) => { res.status(503).json({success:false,code:'NOTIFICATION_CREATION_UNAVAILABLE',message:'Criação direta de notificações indisponível até haver autorização e validação de destinatário.'}); });
router.patch('/:id/read', requireAuth, ...controller.markAsRead);
router.delete('/:id', requireAuth, ...controller.delete);

export default router;

