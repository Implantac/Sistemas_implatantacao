import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logError } from '../config/logger';
import { error } from '../utils/ApiResponse';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = ( _req as any).requestId;

  logError(err, {
    method: _req.method,
    url: (_req.url || '').split('?', 1)[0].split('#', 1)[0],
    ip: _req.ip,
    requestId,
    // Do not emit query parameters or route parameter values: they can carry secrets or personal data.
  });

  if (err.name === 'MulterError') {
    const tooLarge = (err as any).code === 'LIMIT_FILE_SIZE';
    error(res, tooLarge ? 'Arquivo excede o limite de 10 MB.' : 'Upload invalido ou excede os limites permitidos.', tooLarge ? 413 : 400, 'UPLOAD_INVALID');
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    error(res, 'JSON invalido no corpo da requisicao', 400, 'INVALID_JSON', process.env.NODE_ENV !== 'production' ? err.message : undefined);
    return;
  }

  if (err instanceof ZodError) {
    const messages = err.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    error(res, 'Dados invalidos', 400, 'VALIDATION_ERROR', messages);
    return;
  }

  if ((err as any).code === 'P0001' && (err as any).constraint === 'training_progress_preserved') {
    error(res, 'Este módulo possui registros de progresso e não pode ser excluído.', 409, 'TRAINING_PROGRESS_PRESERVED');
    return;
  }

  if ((err as any).code === 'P0001' && ['phase_item_frozen', 'phase_project_mismatch', 'phase_document_frozen', 'document_client_accepted', 'document_event_immutable', 'project_template_frozen', 'project_template_mismatch'].includes((err as any).constraint)) {
    error(res, err.message, 409, 'PHASE_INTEGRITY_CONFLICT');
    return;
  }

  if ((err as any).code === '23505' && (err as any).constraint === 'clients_legacy_company_id_key') {
    error(res, 'Esta empresa já está vinculada a outro cliente.', 409, 'CLIENT_COMPANY_IN_USE');
    return;
  }
  if ((err as any).code === '23503' && (err as any).constraint === 'clients_legacy_company_tenant_fk') {
    error(res, 'Empresa e cliente devem pertencer à mesma organização.', 409, 'CLIENT_COMPANY_TENANT_CONFLICT');
    return;
  }

  if ((err as any).code === '23505') {
    error(res, 'Registro duplicado', 409, 'DUPLICATE_ENTRY');
    return;
  }

  if ((err as any).code === '23503' && ['projects_company_tenant_fk','projects_client_tenant_fk','projects_methodology_tenant_fk','projects_manager_membership_fk','projects_consultant_membership_fk'].includes((err as any).constraint)) {
    error(res, 'Empresa, cliente, metodologia ou responsavel nao pertence a organizacao do projeto, ou o vinculo esta em uso.', 409, 'PROJECT_REFERENCE_CONFLICT');
    return;
  }

  if ((err as any).code === '23503' && ['training_modules_company_tenant_fk', 'training_modules_project_tenant_fk', 'training_progress_module_tenant_fk', 'training_progress_company_tenant_fk'].includes((err as any).constraint)) {
    error(res, 'Empresa, projeto ou módulo não pertence à organização informada.', 409, 'TRAINING_REFERENCE_CONFLICT');
    return;
  }

  if ((err as any).code === '23503') {
    error(res, 'Violacao de integridade referencial', 409, 'FOREIGN_KEY_VIOLATION');
    return;
  }

  if ((err as any).code === 'ECONNREFUSED' || (err as any).code === 'ENOTFOUND') {
    error(res, 'Servico de banco de dados indisponivel', 503, 'DATABASE_UNAVAILABLE');
    return;
  }

  if ((err as any).code?.startsWith('22') || (err as any).code?.startsWith('23')) {
    error(res, 'Erro de banco de dados', 400, 'DATABASE_ERROR', (err as any).detail);
    return;
  }

  const statusCode = (err as any).statusCode || (err as any).status || 500;
  const isServerError = statusCode >= 500;
  const message = isServerError && process.env.NODE_ENV === 'production'
    ? 'Erro interno do servidor'
    : err.message || 'Erro interno do servidor';

  error(
    res,
    message,
    statusCode,
    (err as any).code || 'INTERNAL_ERROR',
    process.env.NODE_ENV !== 'production' ? err.stack : undefined
  );
}

