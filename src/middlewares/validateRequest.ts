import type { Request, Response, NextFunction } from 'express';
import { ZodSchema, z } from 'zod';
import { badRequest } from '../utils/ApiResponse';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().max(10000).default(1),
  limit: z.coerce.number().int().positive().max(200).default(50),
});

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
      badRequest(res, 'Dados invalidos no corpo da requisicao', 'VALIDATION_ERROR', messages);
      return;
    }
    req.body = result.data;
    next();
  };
}

export function validateParams<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
      badRequest(res, 'Parametros de URL invalidos', 'VALIDATION_ERROR', messages);
      return;
    }
    Object.defineProperty(req, 'params', {
      value: result.data as Record<string, string>,
      configurable: true,
      enumerable: true,
      writable: true,
    });
    next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
      badRequest(res, 'Parametros de query invalidos', 'VALIDATION_ERROR', messages);
      return;
    }
    Object.defineProperty(req, 'query', {
      value: result.data as unknown as Record<string, string | string[]>,
      configurable: true,
      enumerable: true,
      writable: true,
    });
    next();
  };
}

