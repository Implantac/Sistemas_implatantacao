import type { RequestHandler } from 'express';
import { z } from 'zod';
import { query } from '../lib/database';
import { asyncHandler } from '../utils/asyncHandler';
import { forbidden } from '../utils/ApiResponse';
import type { AuthenticatedRequest } from './requireAuth';

/** Preflight only: the subsequent mutation is not yet atomic with this check. */
export const requireActiveUserAdmin: RequestHandler = asyncHandler(async (req, res, next) => {
  const actor = (req as AuthenticatedRequest).user;
  if (!z.string().uuid().safeParse(actor?.id).success || !z.string().uuid().safeParse(actor?.organizationId).success) {
    forbidden(res, 'Administrador ou organização inválida.');
    return;
  }
  // admin_saas is a global role in the existing application. This preserves that
  // policy but requires the requested JWT tenant to exist and the actor to remain
  // an active administrator at the moment of the database check.
  const result = await query(`SELECT 1 FROM users u JOIN organizations o ON o.id=$2
    WHERE u.id=$1 AND u.is_active=true AND u.role='admin_saas'`, [actor.id, actor.organizationId]);
  if (!result.rows[0]) {
    forbidden(res, 'Administração de usuários exige administrador SaaS ativo.');
    return;
  }
  next();
});
