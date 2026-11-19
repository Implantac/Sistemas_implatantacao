import type { RequestHandler } from 'express';
import { z } from 'zod';
import { query } from '../lib/database';
import type { AuthenticatedRequest } from './requireAuth';
import { asyncHandler } from '../utils/asyncHandler';
import { badRequest, forbidden, notFound } from '../utils/ApiResponse';

export function requireTaskAccess(action: 'read'|'write'|'delete'): RequestHandler {
  return asyncHandler(async (req,res,next)=>{
    const user=(req as AuthenticatedRequest).user;
    const {rows}=await query(`SELECT u.role AS user_role,u.is_active,m.role AS membership_role FROM users u
      LEFT JOIN organization_memberships m ON m.organization_id=$2 AND m.user_id=u.id WHERE u.id=$1`,[user.id,user.organizationId]);
    const current=rows[0];
    if(!current || current.is_active===false || current.user_role==='client_director' || current.membership_role==='cliente') { forbidden(res,'Sem permissao para tarefas internas.'); return; }
    const globalAdmin=current.user_role==='admin_saas';
    const roles=action==='read'?['admin','gestor','consultor','desenvolvimento']:action==='write'?['admin','gestor','consultor']:['admin','gestor'];
    if(!globalAdmin && !roles.includes(current.membership_role)) {forbidden(res,'Sem permissao para esta acao em tarefas.'); return;}
    const scopedUserId=globalAdmin || ['admin','gestor'].includes(current.membership_role) ? null : user.id;
    if (req.params.id) {
      if (!z.string().uuid().safeParse(req.params.id).success) { badRequest(res,'Tarefa invalida.'); return; }
      const task=await query(`SELECT t.id FROM tasks t WHERE t.id=$1 AND t.organization_id=$2
        AND ($3::uuid IS NULL OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.organization_id=t.organization_id AND pm.project_id=t.project_id AND pm.user_id=$3))`,[req.params.id,user.organizationId,scopedUserId]);
      if (!task.rows[0]) {notFound(res,'Tarefa nao encontrada');return;}
    }
    if(action==='write' && req.body?.projectId !== undefined) {
      if(!z.string().uuid().safeParse(req.body.projectId).success) {badRequest(res,'Projeto invalido.');return;}
      const project=await query(`SELECT p.id FROM projects p WHERE p.id=$1 AND p.organization_id=$2
        AND ($3::uuid IS NULL OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.organization_id=p.organization_id AND pm.project_id=p.id AND pm.user_id=$3))`,[req.body.projectId,user.organizationId,scopedUserId]);
      if(!project.rows[0]) {notFound(res,'Projeto nao encontrado');return;}
    }
    res.locals.taskAccess={scopedUserId};
    next();
  });
}
