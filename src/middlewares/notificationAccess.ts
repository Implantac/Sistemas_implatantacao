import type { RequestHandler } from 'express';
import { z } from 'zod';
import { query } from '../lib/database';
import { asyncHandler } from '../utils/asyncHandler';
import { badRequest, forbidden } from '../utils/ApiResponse';
import type { AuthenticatedRequest } from './requireAuth';

// This condition is also included in each data query to recheck access at statement time.
export const notificationIdentitySql = (organization: string, user: string) => `EXISTS (
  SELECT 1 FROM users nu WHERE nu.id=${user} AND nu.is_active=true
    AND (nu.role='admin_saas' OR EXISTS (SELECT 1 FROM organization_memberships nm
      WHERE nm.organization_id=${organization} AND nm.user_id=nu.id)))`;

export function notificationAccess(source: 'token'|'id'|'orgId'): RequestHandler {
  return asyncHandler(async (req,res,next)=>{
    const actor=(req as AuthenticatedRequest).user;
    const org=source==='token' ? actor.organizationId : req.params[source];
    if (!z.string().uuid().safeParse(org).success) {badRequest(res,'Organização inválida.');return;}
    const result=await query(`SELECT 1 FROM organizations o WHERE o.id=$1 AND ${notificationIdentitySql('o.id','$2')}`,[org,actor.id]);
    if (!result.rows[0]) {forbidden(res,'Sem acesso atual às notificações desta organização.');return;}
    next();
  });
}
