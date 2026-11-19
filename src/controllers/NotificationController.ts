import type { Request, Response } from 'express';
import { z } from 'zod';
import { NotificationService } from '../services/notificationService';
import { success, notFound } from '../utils/ApiResponse';
import { validateBody, validateParams, validateQuery, paginationQuerySchema } from '../middlewares/validateRequest';
import { asyncHandler } from '../utils/asyncHandler';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';

const uuidSchema = z.object({ id: z.string().uuid('ID invalido') });

const createSchema = z.object({
  userId: z.string().uuid('Usuario invalido'),
  companyId: z.string().uuid('Empresa invalida'),
  type: z.string().min(1, 'Tipo obrigatorio'),
  title: z.string().min(1, 'Titulo obrigatorio'),
  message: z.string().min(1, 'Mensagem obrigatoria'),
  actionUrl: z.string().optional(),
});

export class NotificationController {
  private service = new NotificationService();

  list = [
    validateQuery(paginationQuerySchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const result = await this.service.list(user.organizationId, page, limit, user.id);
      success(res, result.data, 200, { page, limit, total: result.total, totalPages: Math.ceil(result.total / limit) });
    }),
  ];

  getById = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const n = await this.service.getById(String(req.params.id), user.organizationId);
      if (!n) { notFound(res, 'Notificacao nao encontrada'); return; }
      success(res, n);
    }),
  ];

  create = [
    validateBody(createSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const created = await this.service.create(req.body, user.organizationId);
      success(res, created, 201);
    }),
  ];

  markAsRead = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const updated = await this.service.markAsRead(String(req.params.id), user.organizationId, user.id);
      if (!updated) { notFound(res, 'Notificacao nao encontrada'); return; }
      success(res, { read: true });
    }),
  ];

  delete = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const deleted = await this.service.delete(String(req.params.id), user.organizationId);
      if (!deleted) { notFound(res, 'Notificacao nao encontrada'); return; }
      success(res, { deleted: true });
    }),
  ];
}

