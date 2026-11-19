import type { Request, Response } from 'express';
import { z } from 'zod';
import { FeedbackService } from '../services/FeedbackService';
import { success, notFound } from '../utils/ApiResponse';
import { validateBody, validateParams, validateQuery, paginationQuerySchema } from '../middlewares/validateRequest';
import { asyncHandler } from '../utils/asyncHandler';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';

const uuidSchema = z.object({ id: z.string().uuid('ID invalido') });

const createSchema = z.object({
  userId: z.string().uuid('Usuario invalido'),
  companyId: z.string().uuid('Empresa invalida'),
  projectId: z.string().uuid().optional(),
  type: z.string().min(1, 'Tipo obrigatorio'),
  rating: z.number().min(0).max(5).optional(),
  title: z.string().min(1, 'Titulo obrigatorio'),
  description: z.string().optional(),
  category: z.string().optional(),
  status: z.enum(['open', 'in_review', 'resolved']).optional(),
});

export class FeedbackController {
  private service = new FeedbackService();

  list = [
    validateQuery(paginationQuerySchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const result = await this.service.list(user.organizationId, page, limit);
      success(res, result.data, 200, { page, limit, total: result.total, totalPages: Math.ceil(result.total / limit) });
    }),
  ];

  getById = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const fb = await this.service.getById(String(req.params.id), user.organizationId);
      if (!fb) { notFound(res, 'Feedback nao encontrado'); return; }
      success(res, fb);
    }),
  ];

  create = [
    validateBody(createSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const created = await this.service.create({ ...req.body, organizationId: user.organizationId });
      success(res, created, 201);
    }),
  ];

  update = [
    validateParams(uuidSchema),
    validateBody(createSchema.partial()),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const updated = await this.service.update(String(req.params.id), user.organizationId, req.body);
      if (!updated) { notFound(res, 'Feedback nao encontrado'); return; }
      success(res, updated);
    }),
  ];

  delete = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const deleted = await this.service.delete(String(req.params.id), user.organizationId);
      if (!deleted) { notFound(res, 'Feedback nao encontrado'); return; }
      success(res, { deleted: true });
    }),
  ];
}

