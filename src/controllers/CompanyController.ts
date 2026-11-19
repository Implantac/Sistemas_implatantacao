import type { Request, Response } from 'express';
import { z } from 'zod';
import { CompanyService } from '../services/CompanyService';
import { success, notFound } from '../utils/ApiResponse';
import { validateBody, validateParams, validateQuery, paginationQuerySchema } from '../middlewares/validateRequest';
import { asyncHandler } from '../utils/asyncHandler';
import { getRequestAuditContext } from '../utils/requestAuditContext';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';

const uuidSchema = z.object({ id: z.string().uuid('ID invalido') });

const createSchema = z.object({
  name: z.string().min(1, 'Razao social obrigatoria'),
  fantasyName: z.string().min(1, 'Nome fantasia obrigatorio'),
  cnpj: z.string().regex(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/, 'CNPJ invalido'),
  email: z.string().email('Email invalido'),
  phone: z.string().min(1, 'Telefone obrigatorio'),
  segment: z.string().optional(),
  implantedSystem: z.string().optional(),
  responsibleName: z.string().optional(),
  status: z.enum(['lead', 'active', 'on_hold', 'inactive']).optional(),
  address: z.object({
    street: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    zipCode: z.string().optional(),
  }).optional(),
  contractData: z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    value: z.number().optional(),
    status: z.enum(['active', 'inactive', 'suspended']).optional(),
  }).optional(),
});

export class CompanyController {
  private service = new CompanyService();

  list = [
    validateQuery(paginationQuerySchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const result = await this.service.list(user.organizationId, page, limit);
      success(res, result.data, 200, { page, limit, total: result.total, totalPages: result.totalPages });
    }),
  ];

  getById = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const company = await this.service.getById(String(req.params.id), user.organizationId);
      if (!company) {
        notFound(res, 'Empresa nao encontrada');
        return;
      }
      success(res, company);
    }),
  ];

  create = [
    validateBody(createSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const company = await this.service.create(req.body, user.organizationId, user.id, getRequestAuditContext(req));
      success(res, company, 201);
    }),
  ];

  update = [
    validateParams(uuidSchema),
    validateBody(createSchema.partial()),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const company = await this.service.update(String(req.params.id), req.body, user.organizationId, user.id, getRequestAuditContext(req));
      if (!company) {
        notFound(res, 'Empresa nao encontrada');
        return;
      }
      success(res, company);
    }),
  ];

  delete = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const deleted = await this.service.delete(String(req.params.id), user.organizationId, user.id, getRequestAuditContext(req));
      if (!deleted) {
        notFound(res, 'Empresa nao encontrada');
        return;
      }
      success(res, { deleted: true });
    }),
  ];
}

