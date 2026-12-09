import type { PoolClient } from 'pg';
import { randomUUID } from 'crypto';
import { PhaseConflict } from './phaseWorkflow';

/** Reopen only the latest progressed phase; preserve prior approval evidence in history. */
export async function reopenPhase(db: PoolClient, projectId: string, phaseId: string, userId: string, reason: string): Promise<void> {
  const justification = typeof reason === 'string' ? reason.trim() : '';
  if (justification.length < 10 || justification.length > 1000) {
    const error = new Error('Informe uma justificativa entre 10 e 1000 caracteres.');
    (error as Error & { statusCode: number }).statusCode = 400;
    throw error;
  }
  const project = await db.query('SELECT status FROM projects WHERE id=$1 FOR UPDATE', [projectId]);
  if (!project.rows[0]) throw new PhaseConflict('Projeto nao encontrado.');
  if (['completed', 'cancelled', 'archived'].includes(project.rows[0].status)) {
    throw new PhaseConflict('Nao e possivel reabrir fase de projeto encerrado, cancelado ou arquivado.');
  }
  const { rows: phases } = await db.query('SELECT * FROM project_phases WHERE project_id=$1 ORDER BY phase_order FOR UPDATE', [projectId]);
  const index = phases.findIndex(p => String(p.id) === phaseId);
  const phase = phases[index];
  if (!phase || phase.status !== 'completed') throw new PhaseConflict('Somente uma fase concluida pode ser reaberta.');
  if (phases.slice(index + 1).some(p => p.status !== 'pending' || p.client_approval_status === 'approved')) {
    throw new PhaseConflict('Nao e possivel reabrir: existe fase posterior iniciada ou aceita.');
  }
  await db.query(`UPDATE project_phases SET status='in_progress', progress_percentual=0,
    completed_at=NULL, client_approval_status='pending', client_approval_verified=false, client_approved_by=NULL,
    client_approved_at=NULL, updated_at=NOW() WHERE id=$1`, [phaseId]);
  await db.query(`INSERT INTO project_phase_history
    (id,organization_id,project_id,project_phase_id,user_id,action,description,metadata)
    VALUES ($1,$2,$3,$4,$5,'phase_reopened',$6,$7::jsonb)`, [
    randomUUID(), phase.organization_id, projectId, phaseId, userId,
    `Fase reaberta. Justificativa: ${justification}`,
    JSON.stringify({ reason: justification, previousStatus: phase.status, previousProgress: phase.progress_percentual,
      previousCompletedAt: phase.completed_at, previousApprovalStatus: phase.client_approval_status, previousApprovalVerified: phase.client_approval_verified,
      previousApprovedBy: phase.client_approved_by, previousApprovedAt: phase.client_approved_at }),
  ]);
}
