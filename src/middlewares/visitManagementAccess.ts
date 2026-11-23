import type { RequestHandler } from 'express';
import { z } from 'zod';
import { query } from '../lib/database';
import { asyncHandler } from '../utils/asyncHandler';
import { badRequest, forbidden } from '../utils/ApiResponse';
import type { AuthenticatedRequest } from './requireAuth';

// Temporary containment: project-scoped visit access has not yet been designed.
export function visitManagementAccess(source: 'token' | 'query' | 'body' | 'visit'): RequestHandler {
  return asyncHandler(async (req, res, next) => {
    const actor = (req as AuthenticatedRequest).user;
    let org: unknown = source === 'token' ? actor.organizationId : source === 'query' ? (req.query.organizationId || actor.organizationId) : source === 'body' ? (req.body?.organizationId || actor.organizationId) : undefined;
    if (source === 'visit') {
      if (!z.string().uuid().safeParse(req.params.id).success) { badRequest(res, 'Visita inválida.'); return; }
      const result = await query('SELECT organization_id FROM visits WHERE id=$1', [req.params.id]);
      if (!result.rows[0]) { res.status(404).json({error:'Visita não encontrada.'}); return; }
      org = result.rows[0].organization_id;
    }
    if (!z.string().uuid().safeParse(org).success) { badRequest(res, 'Organização inválida.'); return; }
    const result = await query(`SELECT 1 FROM users u JOIN organizations o ON o.id=$2
      LEFT JOIN organization_memberships m ON m.organization_id=o.id AND m.user_id=u.id
      WHERE u.id=$1 AND u.is_active=true AND u.role<>'client_director'
        AND (u.role='admin_saas' OR m.role IN ('admin','gestor'))`, [actor.id, org]);
    if (!result.rows[0]) { forbidden(res, 'Visitas temporariamente restritas à gestão até haver escopo seguro por projeto.'); return; }
    res.locals.visitOrganizationId = org;
    next();
  });
}

// Reject invalid cross-tenant references; this preflight does not replace transactional FKs.
export const validateVisitReferences: RequestHandler = asyncHandler(async (req, res, next) => {
  const actor=(req as AuthenticatedRequest).user;
  const org=actor.organizationId;
  const body=req.body;
  let company=body.companyId as string | undefined;
  let project=body.projectId as string | undefined;
  if (req.params.id) {
    const previous=await query('SELECT company_id,project_id FROM visits WHERE id=$1 AND organization_id=$2',[req.params.id,org]);
    if (!previous.rows[0]) {res.status(404).json({error:'Visita não encontrada.'});return;}
    if ((company && company!==previous.rows[0].company_id) || (project && project!==previous.rows[0].project_id)) {
      res.status(409).json({success:false,code:'VISIT_REASSIGNMENT_UNAVAILABLE',message:'Mudança de empresa ou projeto ainda não é suportada.'});return;
    }
    company=previous.rows[0].company_id; project=previous.rows[0].project_id;
  }
  const companyResult=await query('SELECT id FROM companies WHERE id=$1 AND organization_id=$2',[company,org]);
  if (!companyResult.rows[0]) {res.status(404).json({error:'Empresa não encontrada na organização.'});return;}
  if (project) {
    const p=await query('SELECT id FROM projects WHERE id=$1 AND organization_id=$2 AND (company_id=$3 OR client_id=$3)',[project,org,company]);
    if (!p.rows[0]) {res.status(404).json({error:'Projeto não encontrado para esta empresa e organização.'});return;}
  }
  if (body.assignedTo) {
    const user=await query(`SELECT 1 FROM users u JOIN organization_memberships m ON m.user_id=u.id AND m.organization_id=$2
      WHERE u.id=$1 AND u.is_active=true AND u.role<>'client_director'
      AND (m.role IN ('admin','gestor') OR (m.role IN ('consultor','desenvolvimento') AND $3::uuid IS NOT NULL
        AND EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=$2 AND pm.project_id=$3 AND pm.user_id=u.id)))`,[body.assignedTo,org,project || null]);
    if (!user.rows[0]) {res.status(400).json({error:'Responsável não elegível para a visita.'});return;}
  }
  next();
});
