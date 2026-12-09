import { transaction } from '../lib/database';
import type { RequestAuditContext } from '../utils/requestAuditContext';

// Preserves existing history, comments and attachments instead of cascading them away.
export async function deleteVisitSafely(id: string, organizationId: string, userId: string, context: RequestAuditContext = {}) {
  return transaction(async db => {
    const identity=(await db.query('SELECT role,is_active FROM users WHERE id=$1 FOR SHARE',[userId])).rows[0];
    if (!identity || !identity.is_active || identity.role==='client_director') throw Object.assign(new Error('Sem acesso à visita.'),{status:403,code:'VISIT_FORBIDDEN'});
    if (identity.role!=='admin_saas') {
      const membership=(await db.query('SELECT role FROM organization_memberships WHERE organization_id=$1 AND user_id=$2 FOR SHARE',[organizationId,userId])).rows[0];
      if (!membership || !['admin','gestor'].includes(membership.role)) throw Object.assign(new Error('Sem acesso à visita.'),{status:403,code:'VISIT_FORBIDDEN'});
    }
    const visit=(await db.query('SELECT company_id,status,attachments FROM visits WHERE id=$1 AND organization_id=$2 FOR UPDATE',[id,organizationId])).rows[0];
    if (!visit) return null;
    const related=(await db.query(`SELECT EXISTS(SELECT 1 FROM visit_history WHERE visit_id=$1) AS has_history,
      EXISTS(SELECT 1 FROM visit_comments WHERE visit_id=$1) AS has_comments`,[id])).rows[0];
    const attachments=visit.attachments;
    const hasAttachments=attachments!=null && !(Array.isArray(attachments) && attachments.length===0);
    if (related.has_history || related.has_comments || hasAttachments) {
      throw Object.assign(new Error('Visita possui histórico, comentários ou anexos e não pode ser excluída.'),{status:409,code:'VISIT_HISTORY_PRESERVED'});
    }
    await db.query('DELETE FROM visits WHERE id=$1 AND organization_id=$2',[id,organizationId]);
    await db.query(`INSERT INTO audit_logs(user_id,company_id,organization_id,action,resource,resource_id,details,ip_address,user_agent,timestamp)
      VALUES($1,$2,$3,'visit.delete','visits',$4,$5::jsonb,$6,$7,NOW())`,
      [userId,visit.company_id,organizationId,id,JSON.stringify({status:visit.status}),context.ipAddress||null,context.userAgent||null]);
    return {id};
  });
}
