import type { PoolClient } from 'pg';

/** Check current internal membership and project assignment in the caller's transaction.
 * Locks the relevant rows so ordinary deactivation/removal waits until commit. */
export async function assertTaskAssignee(db: PoolClient, organizationId: string, projectId: string, assigneeId: string | null): Promise<void> {
  if (!assigneeId) return;
  const result = await db.query(`SELECT m.role, u.role AS user_role, u.is_active
    FROM organization_memberships m JOIN users u ON u.id=m.user_id
    WHERE m.organization_id=$1 AND m.user_id=$2 FOR SHARE OF m,u`,[organizationId,assigneeId]);
  const row=result.rows[0];
  if (!row || row.is_active === false || row.user_role === 'client_director' || !['admin','gestor','consultor','desenvolvimento'].includes(row.role)) {
    throw Object.assign(new Error('Responsavel deve ser membro ativo com acesso ao projeto.'),{status:409,code:'TASK_ASSIGNEE_CONFLICT'});
  }
  if (['consultor','desenvolvimento'].includes(row.role)) {
    const assigned=await db.query('SELECT user_id FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3 FOR KEY SHARE',[organizationId,projectId,assigneeId]);
    if (!assigned.rows[0]) throw Object.assign(new Error('Responsavel deve ser membro ativo com acesso ao projeto.'),{status:409,code:'TASK_ASSIGNEE_CONFLICT'});
  }
}
