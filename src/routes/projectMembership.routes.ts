import { Router } from 'express';
import { z } from 'zod';
import { query, transaction } from '../lib/database';
import { requireGenericProjectAccess } from '../middlewares/projectAccess';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';
import { asyncHandler } from '../utils/asyncHandler';
import { validateParams } from '../middlewares/validateRequest';
import { badRequest, notFound } from '../utils/ApiResponse';

const router=Router();
const projectParams=z.object({id:z.string().uuid()});
const memberParams=projectParams.extend({userId:z.string().uuid()});
router.get('/:id/members',validateParams(projectParams),requireGenericProjectAccess('delete'),asyncHandler(async(req,res)=>{
  const { organizationId }=(req as AuthenticatedRequest).user;
  const project=await query('SELECT id FROM projects WHERE id=$1 AND organization_id=$2',[req.params.id,organizationId]);
  if (!project.rows[0]) { notFound(res,'Projeto nao encontrado'); return; }
  const {rows}=await query(`SELECT u.id, u.name, u.email, m.role,
    (pm.user_id IS NOT NULL) AS assigned
    FROM organization_memberships m JOIN users u ON u.id=m.user_id
    LEFT JOIN project_memberships pm ON pm.organization_id=m.organization_id AND pm.user_id=m.user_id AND pm.project_id=$2
    WHERE m.organization_id=$1 AND m.role IN ('consultor','desenvolvimento') AND u.role <> 'client_director' AND u.is_active IS NOT FALSE
    ORDER BY u.name,u.id`,[organizationId,req.params.id]);
  res.json({success:true,data:rows});
}));
for (const method of ['put','delete'] as const) {
  router[method]('/:id/members/:userId',validateParams(memberParams),requireGenericProjectAccess('delete'),asyncHandler(async(req,res)=>{
    const actor=(req as AuthenticatedRequest).user;
    const result=await transaction(async db=>{
      const project=await db.query('SELECT id,company_id FROM projects WHERE id=$1 AND organization_id=$2 FOR UPDATE',[req.params.id,actor.organizationId]);
      if(!project.rows[0]) return 'not_found';
      if(method==='put') {
        const target=await db.query(`SELECT m.user_id FROM organization_memberships m JOIN users u ON u.id=m.user_id
          WHERE m.organization_id=$1 AND m.user_id=$2 AND m.role IN ('consultor','desenvolvimento') AND u.role <> 'client_director' AND u.is_active IS NOT FALSE FOR SHARE OF m,u`,[actor.organizationId,req.params.userId]);
        if(!target.rows[0]) return 'invalid_member';
      }
      const mutation=method==='put'
        ? await db.query('INSERT INTO project_memberships(organization_id,project_id,user_id,assigned_by) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING user_id',[actor.organizationId,req.params.id,req.params.userId,actor.id])
        : await db.query('DELETE FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3 RETURNING user_id',[actor.organizationId,req.params.id,req.params.userId]);
      if (mutation.rowCount) await db.query(`INSERT INTO audit_logs(user_id,organization_id,company_id,action,resource,resource_id,details)
        VALUES($1,$2,$6,$3,'project_memberships',$4,$5::jsonb)`,[actor.id,actor.organizationId,method==='put'?'project_member_assigned':'project_member_removed',req.params.id,JSON.stringify({userId:req.params.userId}),project.rows[0].company_id]);
      return 'ok';
    });
    if(result==='not_found') { notFound(res,'Projeto nao encontrado'); return; }
    if(result==='invalid_member') { badRequest(res,'Selecione consultor ou desenvolvimento ativo da organizacao.'); return; }
    res.json({success:true});
  }));
}
export default router;
