import type { Request, Response } from 'express';
import { z } from 'zod';
import { RiskService } from '../services/RiskService';
import { success, notFound } from '../utils/ApiResponse';
import { validateBody, validateParams, validateQuery, paginationQuerySchema } from '../middlewares/validateRequest';
import { asyncHandler } from '../utils/asyncHandler';
import { getRequestAuditContext } from '../utils/requestAuditContext';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';

const uuidSchema = z.object({ id: z.string().uuid('ID invalido') });

const createSchema = z.object({
  title: z.string().min(1, 'Titulo obrigatorio'),
  description: z.string().optional(),
  level: z.enum(['low', 'medium', 'high', 'critical']),
  status: z.enum(['identified', 'analyzing', 'mitigating', 'resolved', 'accepted']).optional(),
  probability: z.number().min(0).max(100).optional(),
  impact: z.number().min(0).max(100).optional(),
  riskScore: z.number().min(0).max(100).optional(),
  mitigation: z.string().optional(),
  actionPlan: z.array(z.any()).optional(),
  ownerId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  companyId: z.string().uuid().optional(),
});

export class RiskController {
  private service = new RiskService();

  list = [
    validateQuery(paginationQuerySchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const filters = {
        projectId: req.query.projectId as string | undefined,
        companyId: req.query.companyId as string | undefined,
      };
      const result = await this.service.list(user.organizationId, page, limit, filters);
      success(res, result.data, 200, { page, limit, total: result.total, totalPages: result.totalPages });
    }),
  ];

  getById = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const risk = await this.service.getById(String(req.params.id), user.organizationId);
      if (!risk) {
        notFound(res, 'Risco nao encontrado');
        return;
      }
      success(res, risk);
    }),
  ];

  create = [
    validateBody(createSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const risk = await this.service.create(req.body, user.organizationId, user.id, getRequestAuditContext(req));
      success(res, risk, 201);
    }),
  ];

  update = [
    validateParams(uuidSchema),
    validateBody(createSchema.partial()),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const risk = await this.service.update(String(req.params.id), req.body, user.organizationId, user.id, getRequestAuditContext(req));
      if (!risk) {
        notFound(res, 'Risco nao encontrado');
        return;
      }
      success(res, risk);
    }),
  ];

  delete = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const deleted = await this.service.delete(String(req.params.id), user.organizationId, user.id, getRequestAuditContext(req));
      if (!deleted) {
        notFound(res, 'Risco nao encontrado');
        return;
      }
      success(res, { deleted: true });
    }),
  ];
}

