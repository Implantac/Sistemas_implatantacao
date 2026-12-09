import type { Request, Response } from 'express';
import { z } from 'zod';
import { VisitService } from '../services/VisitService';
import { success, notFound } from '../utils/ApiResponse';
import { validateBody, validateParams, validateQuery, paginationQuerySchema } from '../middlewares/validateRequest';
import { asyncHandler } from '../utils/asyncHandler';
import { getRequestAuditContext } from '../utils/requestAuditContext';
import { validateVisitReferences } from '../middlewares/visitManagementAccess';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';

const uuidSchema = z.object({ id: z.string().uuid('ID invalido') });
const commentParamsSchema = z.object({
  id: z.string().uuid('ID de visita invalido'),
  commentId: z.string().uuid('ID de comentario invalido'),
});

const createSchema = z.object({
  title: z.string().min(1, 'Titulo obrigatorio'),
  description: z.string().optional(),
  companyId: z.string().uuid('Empresa invalida'),
  projectId: z.string().uuid().optional(),
  clientName: z.string().optional(),
  clientContact: z.string().optional(),
  address: z.string().optional(),
  scheduledDate: z.string().min(1, 'Data obrigatoria'),
  duration: z.number().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  assignedTo: z.string().uuid().optional(),
  notes: z.string().optional(),
  checklist: z.array(z.any()).optional(),
  attachments: z.array(z.any()).optional(),
  location: z.any().optional(),
});

const commentSchema = z.object({
  content: z.string().trim().min(1, 'Comentario obrigatorio'),
  mentions: z.array(z.string().uuid()).optional(),
  attachments: z.array(z.any()).optional(),
  parentId: z.string().uuid().optional(),
});

const updateCommentSchema = z.object({
  content: z.string().trim().min(1, 'Comentario obrigatorio'),
});

const historyQuerySchema = z.object({
  action: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).optional(),
});

export class VisitController {
  private service = new VisitService();

  list = [
    validateQuery(paginationQuerySchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const status = req.query.status as string | undefined;
      const result = await this.service.list(user.organizationId, page, limit, status);
      success(res, result.data, 200, { page, limit, total: result.total, totalPages: Math.ceil(result.total / limit) });
    }),
  ];

  getById = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const visit = await this.service.getById(String(req.params.id), user.organizationId);
      if (!visit) { notFound(res, 'Visita nao encontrada'); return; }
      success(res, visit);
    }),
  ];

  create = [
    validateBody(createSchema),
    validateVisitReferences,
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const created = await this.service.create(req.body, user.organizationId, user.id, getRequestAuditContext(req));
      success(res, created, 201);
    }),
  ];

  update = [
    validateParams(uuidSchema),
    validateBody(createSchema.partial()),
    validateVisitReferences,
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const updated = await this.service.update(String(req.params.id), req.body, user.organizationId, user.id, getRequestAuditContext(req));
      if (!updated) { notFound(res, 'Visita nao encontrada'); return; }
      success(res, updated);
    }),
  ];

  delete = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const deleted = await this.service.delete(String(req.params.id), user.organizationId, user.id, getRequestAuditContext(req));
      if (!deleted) { notFound(res, 'Visita nao encontrada'); return; }
      success(res, { deleted: true });
    }),
  ];

  listComments = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const comments = await this.service.listComments(String(req.params.id), user.organizationId);
      success(res, comments);
    }),
  ];

  createComment = [
    validateParams(uuidSchema),
    validateBody(commentSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const created = await this.service.createComment(
        String(req.params.id),
        req.body,
        user.organizationId,
        user.id,
        getRequestAuditContext(req)
      );
      if (!created) { notFound(res, 'Visita nao encontrada'); return; }
      success(res, created, 201);
    }),
  ];

  updateComment = [
    validateParams(commentParamsSchema),
    validateBody(updateCommentSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const updated = await this.service.updateComment(
        String(req.params.id),
        String(req.params.commentId),
        req.body.content,
        user.organizationId,
        user.id,
        getRequestAuditContext(req)
      );
      if (!updated) { notFound(res, 'Comentario nao encontrado'); return; }
      success(res, updated);
    }),
  ];

  deleteComment = [
    validateParams(commentParamsSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const deleted = await this.service.deleteComment(
        String(req.params.id),
        String(req.params.commentId),
        user.organizationId,
        user.id,
        getRequestAuditContext(req)
      );
      if (!deleted) { notFound(res, 'Comentario nao encontrado'); return; }
      success(res, { deleted: true });
    }),
  ];

  listHistory = [
    validateParams(uuidSchema),
    validateQuery(historyQuerySchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const { action, limit } = req.query as unknown as { action?: string; limit?: number };
      const history = await this.service.listHistory(String(req.params.id), user.organizationId, action, limit);
      success(res, history);
    }),
  ];
}

