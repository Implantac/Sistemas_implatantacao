import type { PoolClient } from 'pg';
import { randomUUID } from 'crypto';
import { readVerifiedDocument } from './privateDocumentStorage';

export class PhaseConflict extends Error {
  statusCode = 409;
}

async function history(db: PoolClient, phase: any, userId: string | null, action: string, description: string, metadata: object = {}) {
  await db.query(`INSERT INTO project_phase_history
    (id, organization_id, project_id, project_phase_id, user_id, action, description, metadata)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb)`,
    [randomUUID(), phase.organization_id, phase.project_id, phase.id, userId, action, description, JSON.stringify(metadata)]);
}

async function lockProjectAndPhases(db: PoolClient, projectId: string) {
  await db.query('SELECT id FROM projects WHERE id = $1 FOR UPDATE', [projectId]);
  const result = await db.query('SELECT * FROM project_phases WHERE project_id = $1 ORDER BY phase_order FOR UPDATE', [projectId]);
  return result.rows;
}

async function checkReadiness(db: PoolClient, phase: any) {
  const { rows } = await db.query(`SELECT
    (SELECT count(*) FROM project_checklists WHERE project_id = $1 AND project_phase_id = $2 AND is_required = true AND is_completed = false)::int AS checklist,
    (SELECT count(*) FROM tasks WHERE project_id = $1 AND phase_id = $2::text AND status <> 'completed')::int AS tasks,
    (SELECT count(*) FROM trainings WHERE project_id = $1 AND project_phase_id = $2 AND status NOT IN ('completed', 'cancelled'))::int AS trainings`, [phase.project_id, phase.id]);
  const r = rows[0];
  const pending = [r.checklist && `${r.checklist} item(ns) obrigatorio(s) de checklist`, r.tasks && `${r.tasks} tarefa(s)`, r.trainings && `${r.trainings} treinamento(s)`].filter(Boolean);
  if (pending.length) throw new PhaseConflict(`Nao e possivel concluir ou aceitar a fase: pendentes ${pending.join(', ')}.`);
}

export async function updatePhase(db: PoolClient, projectId: string, phaseId: string, body: any, userId: string | null) {
  const phases = await lockProjectAndPhases(db, projectId);
  const index = phases.findIndex(p => String(p.id) === phaseId);
  if (index < 0) throw new PhaseConflict('Fase nao encontrada.');
  const phase = phases[index];
  const next = body.status ?? phase.status;
  if (phase.status === 'completed' && (
    (body.name != null && body.name !== phase.name) ||
    (body.description != null && body.description !== phase.description) ||
    (body.targetDate != null && String(body.targetDate).slice(0, 10) !== (phase.target_date ? String(phase.target_date).slice(0, 10) : null)) ||
    (body.progressPercentual != null && body.progressPercentual !== phase.progress_percentual)
  )) throw new PhaseConflict('Os dados de uma fase concluida nao podem ser alterados.');
  if (!['pending', 'in_progress', 'blocked', 'completed'].includes(next)) throw new PhaseConflict('Status de fase invalido.');
  if (next !== phase.status) {
    const transitions: Record<string, string[]> = { pending: ['in_progress', 'blocked'], in_progress: ['blocked', 'completed'], blocked: ['in_progress'], completed: [] };
    if (!transitions[phase.status]?.includes(next)) {
      if (phase.status === 'completed') throw new PhaseConflict('Fase concluida so pode ser reaberta pela operacao de reabertura.');
      if (next === 'completed') throw new PhaseConflict('Para concluir a fase, primeiro coloque-a em andamento e cumpra os requisitos de conclusao.');
      throw new PhaseConflict('Transicao de status nao permitida para a fase atual.');
    }
    if (next === 'in_progress' && index > 0 && (phases[index - 1].status !== 'completed' || (phases[index - 1].client_approval_status !== 'approved' || !phases[index - 1].client_approval_verified))) {
      throw new PhaseConflict('A fase anterior precisa estar concluida e aceita pelo cliente.');
    }
    if (next === 'completed') await checkReadiness(db, phase);
  }
  if (body.progressPercentual != null && (!Number.isInteger(body.progressPercentual) || body.progressPercentual < 0 || body.progressPercentual > 100)) throw new PhaseConflict('Progresso deve ser um inteiro entre 0 e 100.');
  await db.query(`UPDATE project_phases SET name = COALESCE($1,name), description = COALESCE($2,description),
    status = $3, progress_percentual = CASE WHEN $3 = 'completed' THEN 100 ELSE COALESCE($4,progress_percentual) END,
    target_date = COALESCE($5::date,target_date), completed_at = CASE WHEN $3 = 'completed' THEN COALESCE(completed_at,NOW()) ELSE completed_at END,
    start_date = CASE WHEN $3 = 'in_progress' THEN COALESCE(start_date,CURRENT_DATE) ELSE start_date END, updated_at = NOW() WHERE id = $6`,
    [body.name || null, body.description || null, next, body.progressPercentual ?? null, body.targetDate || null, phaseId]);
  if (next !== phase.status) await history(db, phase, userId, 'phase_status_changed', `Status alterado de ${phase.status} para ${next}.`, { from: phase.status, to: next });
}

export async function promotePhase(db: PoolClient, projectId: string, phaseId: string, userId: string | null) {
  const phases = await lockProjectAndPhases(db, projectId);
  const index = phases.findIndex(p => String(p.id) === phaseId);
  if (index < 0) throw new PhaseConflict('Fase nao encontrada.');
  const phase = phases[index], next = phases[index + 1];
  if (phase.status !== 'completed' || phase.client_approval_status !== 'approved' || !phase.client_approval_verified) throw new PhaseConflict('Conclua a fase e obtenha o aceite do cliente antes de avancar.');
  await checkReadiness(db, phase);
  if (!next) throw new PhaseConflict('Esta e a ultima fase; nao existe uma proxima etapa.');
  if (next.status !== 'pending') throw new PhaseConflict('A proxima fase nao esta pendente.');
  await db.query("UPDATE project_phases SET status = 'in_progress', start_date = COALESCE(start_date, CURRENT_DATE), updated_at = NOW() WHERE id = $1", [next.id]);
  await history(db, phase, userId, 'phase_promoted', `Fase seguinte iniciada: ${next.name}.`, { nextPhaseId: next.id });
  await history(db, next, userId, 'phase_status_changed', 'Fase iniciada pela promocao da etapa anterior.', { from: 'pending', to: 'in_progress', previousPhaseId: phase.id });
}

export async function approvePhase(db: PoolClient, projectId: string, phaseId: string, userId: string | null) {
  const phases = await lockProjectAndPhases(db, projectId);
  const phase = phases.find(p => String(p.id) === phaseId);
  if (!phase || phase.status !== 'completed') throw new PhaseConflict('Fase inexistente ou ainda nao concluida.');
  await checkReadiness(db, phase);
  if (phase.client_approval_status === 'approved' && phase.client_approval_verified) return;
  const documents = await db.query(`SELECT id, title, file_url AS "fileUrl", version_number AS "versionNumber",
    approval_status AS "approvalStatus", client_approval_status AS "clientApprovalStatus", client_approval_verified AS "clientApprovalVerified", content_sha256 AS "contentSha256", storage_key AS "storageKey"
    FROM documents WHERE project_id=$1 AND project_phase_id=$2 AND is_client_visible=true ORDER BY id`, [projectId, phaseId]);
  for (const document of documents.rows) {
    if (!document.storageKey) continue; // External links cannot be checked or frozen by this application.
    try { await readVerifiedDocument(document.storageKey, document.contentSha256); }
    catch { throw new PhaseConflict('Um documento local da fase esta indisponivel ou com integridade comprometida.'); }
  }
  await db.query("UPDATE project_phases SET client_approval_status = 'approved', client_approval_verified = true, client_approved_by = $1, client_approved_at = NOW(), updated_at = NOW() WHERE id = $2", [userId, phaseId]);
  await history(db, phase, userId, 'phase_approved', 'Fase aceita pelo cliente.', {
    visibleDocuments: documents.rows.map(({ storageKey: _key, ...document }) => document),
    previousApprovalStatus: phase.client_approval_status, previousApprovalVerified: phase.client_approval_verified,
    previousApprovedBy: phase.client_approved_by, previousApprovedAt: phase.client_approved_at,
    evidenceNote: 'Metadados dos documentos visiveis no momento do aceite; arquivos locais incluem SHA-256, links externos nao sao verificados.',
  });
}
