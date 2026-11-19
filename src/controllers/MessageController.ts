import type { Request, Response } from 'express';
import { z } from 'zod';
import { MessageService } from '../services/MessageService';
import { success, notFound } from '../utils/ApiResponse';
import { validateBody, validateParams, validateQuery, paginationQuerySchema } from '../middlewares/validateRequest';
import { asyncHandler } from '../utils/asyncHandler';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';

const uuidSchema = z.object({ id: z.string().uuid('ID invalido') });

const createSchema = z.object({
  content: z.string().min(1, 'Conteudo obrigatorio'),
  senderId: z.string().uuid('Remetente invalido'),
  type: z.enum(['text', 'system', 'file']).optional(),
  projectId: z.string().uuid().optional(),
  companyId: z.string().uuid('Empresa invalida'),
  attachments: z.array(z.any()).optional(),
  recipients: z.array(z.string().uuid()).optional(),
  mentions: z.array(z.string().uuid()).optional(),
  parentId: z.string().uuid().optional(),
});

export class MessageController {
  private service = new MessageService();

  list = [
    validateQuery(paginationQuerySchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const projectId = req.query.projectId as string | undefined;
      const companyId = req.query.companyId as string | undefined;
      const result = await this.service.list(user.organizationId, page, limit, projectId, companyId);
      success(res, result.data, 200, { page, limit, total: result.total, totalPages: Math.ceil(result.total / limit) });
    }),
  ];

  getById = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const msg = await this.service.getById(String(req.params.id), user.organizationId);
      if (!msg) { notFound(res, 'Mensagem nao encontrada'); return; }
      success(res, msg);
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

  delete = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const deleted = await this.service.delete(String(req.params.id), user.organizationId);
      if (!deleted) { notFound(res, 'Mensagem nao encontrada'); return; }
      success(res, { deleted: true });
    }),
  ];
}

