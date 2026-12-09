import type { Response } from 'express';
import type { ApiSuccessResponse, ApiErrorResponse, PaginationMeta } from '../types/api';

export function success<T>(res: Response, data: T, statusCode = 200, meta?: PaginationMeta): void {
  const response: ApiSuccessResponse<T> = { success: true, data };
  if (meta) response.meta = meta;
  res.status(statusCode).json(response);
}

export function error(
  res: Response,
  message: string,
  statusCode = 500,
  code = 'INTERNAL_ERROR',
  details?: unknown
): void {
  const response: ApiErrorResponse = { success: false, message, code };
  if (details !== undefined) response.details = details;
  res.status(statusCode).json(response);
}

export function badRequest(res: Response, message: string, code = 'BAD_REQUEST', details?: unknown): void {
  error(res, message, 400, code, details);
}

export function unauthorized(res: Response, message = 'Nao autorizado', code = 'UNAUTHORIZED'): void {
  error(res, message, 401, code);
}

export function forbidden(res: Response, message = 'Acesso negado', code = 'FORBIDDEN'): void {
  error(res, message, 403, code);
}

export function notFound(res: Response, message = 'Recurso nao encontrado', code = 'NOT_FOUND'): void {
  error(res, message, 404, code);
}

export function conflict(res: Response, message: string, code = 'CONFLICT'): void {
  error(res, message, 409, code);
}

