import type { Request, Response } from 'express';
import { z } from 'zod';
import { TrainingModuleService } from '../services/TrainingModuleService';
import { success, notFound } from '../utils/ApiResponse';
import { validateBody, validateParams, validateQuery, paginationQuerySchema } from '../middlewares/validateRequest';
import { asyncHandler } from '../utils/asyncHandler';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';
import { getRequestAuditContext } from '../utils/requestAuditContext';

const uuidSchema = z.object({ id: z.string().uuid('ID invalido') });

const createSchema = z.object({
  title: z.string().min(1, 'Titulo obrigatorio'),
  module: z.string().optional(),
  description: z.string().optional(),
  type: z.string().optional(),
  content: z.string().optional(),
  duration: z.number().optional(),
  companyId: z.string().uuid('Empresa invalida'),
  projectId: z.string().uuid().nullish(),
  isRequired: z.boolean().optional(),
  order: z.number().optional(),
  responsibleUserId: z.string().uuid().nullish(),
  participants: z.array(z.any()).optional(),
  startDate: z.string().nullish(),
  startTime: z.string().nullish(),
});

export class TrainingModuleController {
  private service = new TrainingModuleService();

  list = [
    validateQuery(paginationQuerySchema.extend({ companyId: z.string().uuid().optional(), projectId: z.string().uuid().optional() })),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const companyId = req.query.companyId as string | undefined;
      const projectId = req.query.projectId as string | undefined;
      const result = await this.service.list(user.organizationId, page, limit, companyId, projectId, res.locals.trainingAccess.scopedUserId);
      success(res, result.data, 200, { page, limit, total: result.total, totalPages: Math.ceil(result.total / limit) });
    }),
  ];

  getById = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const tm = await this.service.getById(String(req.params.id), user.organizationId, res.locals.trainingAccess.scopedUserId);
      if (!tm) { notFound(res, 'Modulo nao encontrado'); return; }
      success(res, tm);
    }),
  ];

  create = [
    validateBody(createSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const created = await this.service.create(req.body, user.organizationId, res.locals.trainingAccess.scopedUserId, user.id, getRequestAuditContext(req));
      if (!created) { notFound(res, 'Projeto ou empresa nao encontrada'); return; }
      success(res, created, 201);
    }),
  ];

  update = [
    validateParams(uuidSchema),
    validateBody(createSchema.partial()),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const updated = await this.service.update(String(req.params.id), req.body, user.organizationId, res.locals.trainingAccess.scopedUserId, user.id, getRequestAuditContext(req));
      if (!updated) { notFound(res, 'Modulo nao encontrado'); return; }
      success(res, updated);
    }),
  ];

  delete = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const deleted = await this.service.delete(String(req.params.id), user.organizationId, res.locals.trainingAccess.scopedUserId, user.id, getRequestAuditContext(req));
      if (!deleted) { notFound(res, 'Modulo nao encontrado'); return; }
      success(res, { deleted: true });
    }),
  ];
}

