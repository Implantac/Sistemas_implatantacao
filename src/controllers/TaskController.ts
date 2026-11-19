import type { Request, Response } from 'express';
import { z } from 'zod';
import { TaskService } from '../services/TaskService';
import { success, notFound } from '../utils/ApiResponse';
import { validateBody, validateParams, validateQuery, paginationQuerySchema } from '../middlewares/validateRequest';
import { asyncHandler } from '../utils/asyncHandler';
import { getRequestAuditContext } from '../utils/requestAuditContext';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';

const uuidSchema = z.object({ id: z.string().uuid('ID invalido') });

const createSchema = z.object({
  title: z.string().min(1, 'Titulo obrigatorio'),
  description: z.string().optional(),
  status: z.enum(['pending', 'in_progress', 'completed', 'blocked']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  assigneeId: z.string().uuid().optional(),
  reporterId: z.string().uuid().optional(),
  dueDate: z.string().optional(),
  projectId: z.string().uuid(),
  phaseId: z.string().uuid().optional(),
  progress: z.number().min(0).max(100).optional(),
  estimatedHours: z.number().min(0).optional(),
  actualHours: z.number().min(0).optional(),
  tags: z.array(z.string()).optional(),
});

export class TaskController {
  private service = new TaskService();

  list = [
    validateQuery(paginationQuerySchema.extend({projectId: z.string().uuid().optional()})),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const projectId = req.query.projectId as string | undefined;
      const result = await this.service.list(user.organizationId, page, limit, projectId, res.locals.taskAccess.scopedUserId);
      success(res, result.data, 200, { page, limit, total: result.total, totalPages: result.totalPages });
    }),
  ];

  getById = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const task = await this.service.getById(String(req.params.id), user.organizationId);
      if (!task) {
        notFound(res, 'Tarefa nao encontrada');
        return;
      }
      success(res, task);
    }),
  ];

  create = [
    validateBody(createSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const task = await this.service.create(req.body, user.organizationId, user.id, getRequestAuditContext(req));
      success(res, task, 201);
    }),
  ];

  update = [
    validateParams(uuidSchema),
    validateBody(createSchema.partial()),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const task = await this.service.update(String(req.params.id), req.body, user.organizationId, user.id, getRequestAuditContext(req));
      if (!task) {
        notFound(res, 'Tarefa nao encontrada');
        return;
      }
      success(res, task);
    }),
  ];

  delete = [
    validateParams(uuidSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = (req as AuthenticatedRequest).user;
      const deleted = await this.service.delete(String(req.params.id), user.organizationId, user.id, getRequestAuditContext(req));
      if (!deleted) {
        notFound(res, 'Tarefa nao encontrada');
        return;
      }
      success(res, { deleted: true });
    }),
  ];
}

