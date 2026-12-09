import type { RequestHandler } from 'express';
import { query } from '../lib/database';
import type { AuthenticatedRequest } from './requireAuth';
import { forbidden } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export type ProjectAccess = { canReadFinancial: boolean; scopedUserId: string | null };
const projectReadRoles = new Set(['admin', 'gestor', 'consultor', 'desenvolvimento']);
const projectWriteRoles = new Set(['admin', 'gestor', 'consultor']);
const projectDeleteRoles = new Set(['admin', 'gestor']);

/** Organization role plus explicit assignment for scoped internal roles. */
export function requireGenericProjectAccess(action: 'read' | 'write' | 'delete'): RequestHandler {
  return asyncHandler(async (req, res, next) => {
    const user = (req as AuthenticatedRequest).user;
    const { rows } = await query(`SELECT u.role AS user_role, u.is_active, m.role AS membership_role
      FROM users u LEFT JOIN organization_memberships m ON m.user_id=u.id AND m.organization_id=$2
      WHERE u.id=$1`, [user.id,user.organizationId]);
    const identity = rows[0];
    if (!identity || identity.is_active === false || identity.user_role === 'client_director' || identity.membership_role === 'cliente') {
      forbidden(res, 'Sem permissao para acessar projetos internos.'); return;
    }
    const isAdmin = identity.user_role === 'admin_saas';
    const allowed = action === 'read' ? projectReadRoles : action === 'write' ? projectWriteRoles : projectDeleteRoles;
    if (!isAdmin && !allowed.has(String(identity.membership_role || ''))) {
      forbidden(res, 'Sem permissao para esta operacao de projetos.'); return;
    }
    const canReadFinancial = isAdmin || ['admin','gestor'].includes(identity.membership_role);
    if (action === 'write' && !canReadFinancial && req.body && (Object.prototype.hasOwnProperty.call(req.body,'budget') || Object.prototype.hasOwnProperty.call(req.body,'spent'))) {
      forbidden(res, 'Sem permissao para alterar valores financeiros do projeto.'); return;
    }
    const scopedUserId = isAdmin || ['admin','gestor'].includes(identity.membership_role) ? null : user.id;
    if (scopedUserId && req.params.id) {
      const found = await query('SELECT 1 FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3', [user.organizationId,req.params.id,scopedUserId]);
      if (!found.rows[0]) { res.status(404).json({success:false,message:'Projeto nao encontrado',code:'NOT_FOUND'}); return; }
    }
    res.locals.projectAccess = { canReadFinancial, scopedUserId } satisfies ProjectAccess;
    next();
  });
}

export function redactProjectFinancials<T extends Record<string, any>>(project: T, access: ProjectAccess): T {
  if (access.canReadFinancial) return project;
  const { budget: _budget, spent: _spent, ...safe } = project;
  return safe as T;
}
