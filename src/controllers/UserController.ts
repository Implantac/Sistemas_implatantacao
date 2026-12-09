import type { Request, Response } from 'express';
import { z } from 'zod';
import { UserService } from '../services/UserService';
import { success, notFound, conflict } from '../utils/ApiResponse';
import { validateBody, validateParams, validateQuery, paginationQuerySchema } from '../middlewares/validateRequest';
import { asyncHandler } from '../utils/asyncHandler';
import { getRequestAuditContext } from '../utils/requestAuditContext';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';
import { USER_ROLE_VALUES } from '../utils/userRoles';

const uuidSchema = z.object({ id: z.string().uuid('ID invalido') });

const createSchema = z.object({
  name: z.string().min(1, 'Nome obrigatorio'),
  email: z.string().email('Email invalido'),
  role: z.enum(USER_ROLE_VALUES),
  password: z.string().min(8, 'Senha deve ter no minimo 8 caracteres'),
  companyId: z.string().optional(),
  permissions: z.array(z.string()).optional(),
  phone: z.string().optional(),
  department: z.string().optional(),
  birthDate: z.string().optional(),
});

export class UserController {
  private service = new UserService();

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
      const found = await this.service.getById(String(req.params.id), user.organizationId);
      if (!found) {
        notFound(res, 'Usuario nao encontrado');
        return;
      }
      success(res, found);
    }),
  ];

  create = [
    validateBody(createSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      try {
        const created = await this.service.create(req.body as any, user.organizationId, user.id, getRequestAuditContext(req));
        success(res, created, 201);
      } catch (err: any) {
        if (err.statusCode === 409) {
          conflict(res, err.message);
          return;
        }
        throw err;
      }
    }),
  ];

  update = [
    validateParams(uuidSchema),
    validateBody(createSchema.partial().omit({ password: true })),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      try {
        const updated = await this.service.update(String(req.params.id), req.body as any, user.organizationId, user.id, getRequestAuditContext(req));
        if (!updated) {
          notFound(res, 'Usuario nao encontrado');
          return;
        }
        success(res, updated);
      } catch (err: any) {
        if (err.statusCode === 409) {
          conflict(res, err.message);
          return;
        }
        throw err;
      }
    }),
  ];

  delete = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const deleted = await this.service.delete(String(req.params.id), user.organizationId, user.id, getRequestAuditContext(req));
      if (!deleted) {
        notFound(res, 'Usuario nao encontrado');
        return;
      }
      success(res, { deleted: true });
    }),
  ];
}

