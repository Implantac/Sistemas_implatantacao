import type { RequestHandler } from 'express';
import { z } from 'zod';
import { query } from '../lib/database';
import type { AuthenticatedRequest } from './requireAuth';
import { asyncHandler } from '../utils/asyncHandler';
import { badRequest, forbidden, notFound } from '../utils/ApiResponse';

// Standalone modules remain visible to eligible internal organization members.
// A project-linked module requires access to its project, even when addressed by ID.
export function requireTrainingAccess(action: 'read' | 'write' | 'delete'): RequestHandler {
  return asyncHandler(async (req, res, next) => {
    const user = (req as AuthenticatedRequest).user;
    const identity = (await query(`SELECT u.role AS user_role,u.is_active,m.role AS membership_role FROM users u
      LEFT JOIN organization_memberships m ON m.organization_id=$2 AND m.user_id=u.id WHERE u.id=$1`, [user.id,user.organizationId])).rows[0];
    const roles = action === 'read' ? ['admin','gestor','consultor','desenvolvimento'] : action === 'write' ? ['admin','gestor','consultor'] : ['admin','gestor'];
    if (!identity || identity.is_active === false || identity.user_role === 'client_director' || identity.membership_role === 'cliente' ||
      (identity.user_role !== 'admin_saas' && !roles.includes(identity.membership_role))) {
      forbidden(res,'Sem permissao para esta operacao de treinamentos.'); return;
    }
    const scopedUserId = identity.user_role === 'admin_saas' || ['admin','gestor'].includes(identity.membership_role) ? null : user.id;
    res.locals.trainingAccess = { scopedUserId };
    if (action === 'write') {
      if (req.body?.companyId != null && z.string().uuid().safeParse(req.body.companyId).success) {
        const company = await query('SELECT 1 FROM companies WHERE id=$1 AND organization_id=$2', [req.body.companyId,user.organizationId]);
        if (!company.rows[0]) { notFound(res,'Empresa nao encontrada'); return; }
      }
      if (req.body?.projectId != null && z.string().uuid().safeParse(req.body.projectId).success) {
        const project = await query(`SELECT 1 FROM projects p WHERE p.id=$1 AND p.organization_id=$2 AND
          ($3::uuid IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=p.organization_id AND pm.project_id=p.id AND pm.user_id=$3))`, [req.body.projectId,user.organizationId,scopedUserId]);
        if (!project.rows[0]) { notFound(res,'Projeto nao encontrado'); return; }
      }
      if (req.body?.responsibleUserId != null && z.string().uuid().safeParse(req.body.responsibleUserId).success) {
        const responsible = await query(`SELECT 1 FROM users u JOIN organization_memberships m ON m.user_id=u.id AND m.organization_id=$2 WHERE u.id=$1 AND u.is_active IS NOT FALSE AND u.role <> 'client_director' AND m.role IN ('admin','gestor','consultor','desenvolvimento')`, [req.body.responsibleUserId,user.organizationId]);
        if (!responsible.rows[0]) { notFound(res,'Responsavel nao encontrado'); return; }
      }
      if (req.body?.projectId != null && !z.string().uuid().safeParse(req.body.projectId).success) { badRequest(res,'Projeto invalido'); return; }
    }
    next();
  });
}
