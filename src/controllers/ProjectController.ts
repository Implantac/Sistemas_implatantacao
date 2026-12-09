import type { Request, Response } from 'express';
import { z } from 'zod';
import { ProjectService } from '../services/ProjectService';
import { success, notFound } from '../utils/ApiResponse';
import { validateBody, validateParams, validateQuery, paginationQuerySchema } from '../middlewares/validateRequest';
import { asyncHandler } from '../utils/asyncHandler';
import { getRequestAuditContext } from '../utils/requestAuditContext';
import { redactProjectFinancials } from '../middlewares/projectAccess';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';

const uuidSchema = z.object({ id: z.string().uuid('ID invalido') });

const createSchema = z.object({
  name: z.string().min(1, 'Nome do projeto obrigatorio'),
  description: z.string().optional(),
  companyId: z.string().uuid('Empresa invalida'),
  clientId: z.string().uuid('Cliente invalido').optional(),
  systemName: z.string().optional(),
  status: z.enum(['planning', 'in_progress', 'review', 'completed', 'delayed', 'cancelled']).optional(),
  progress: z.number().min(0).max(100).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  forecastDate: z.string().optional(),
  budget: z.number().min(0).optional(),
  spent: z.number().min(0).optional(),
  managerId: z.string().uuid().optional(),
  consultantResponsibleId: z.string().uuid().optional(),
  methodologyId: z.string().uuid().optional(),
  templateId: z.string().uuid().optional(),
  phases: z.array(z.any()).optional(),
});

export class ProjectController {
  private service = new ProjectService();

  list = [
    validateQuery(paginationQuerySchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const result = await this.service.list(user.organizationId, page, limit, res.locals.projectAccess.scopedUserId);
      success(res, result.data.map(project => redactProjectFinancials(project, res.locals.projectAccess)), 200, { page, limit, total: result.total, totalPages: result.totalPages });
    }),
  ];

  getById = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const project = await this.service.getById(String(req.params.id), user.organizationId);
      if (!project) {
        notFound(res, 'Projeto nao encontrado');
        return;
      }
      success(res, redactProjectFinancials(project, res.locals.projectAccess));
    }),
  ];

  create = [
    validateBody(createSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const project = await this.service.create(req.body, user.organizationId, user.id, getRequestAuditContext(req), Boolean(res.locals.projectAccess.scopedUserId));
      success(res, redactProjectFinancials(project, res.locals.projectAccess), 201);
    }),
  ];

  update = [
    validateParams(uuidSchema),
    validateBody(createSchema.partial()),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const project = await this.service.update(String(req.params.id), req.body, user.organizationId, user.id, getRequestAuditContext(req));
      if (!project) {
        notFound(res, 'Projeto nao encontrado');
        return;
      }
      success(res, redactProjectFinancials(project, res.locals.projectAccess));
    }),
  ];

  delete = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const deleted = await this.service.delete(String(req.params.id), user.organizationId, user.id, getRequestAuditContext(req));
      if (!deleted) {
        notFound(res, 'Projeto nao encontrado');
        return;
      }
      success(res, { deleted: true });
    }),
  ];
}

