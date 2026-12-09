import type { PoolClient } from 'pg';
import { randomUUID } from 'crypto';
import { PhaseConflict } from './phaseWorkflow';
import { readVerifiedDocument } from './privateDocumentStorage';

// Shared lock order: project first, then document. Revalidate the project after locking.
async function lockDocument(db: PoolClient, id: string, expectedProjectId: string | null, expectedOrganizationId: string) {
  if (expectedProjectId) {
    const project = await db.query('SELECT id FROM projects WHERE id=$1 FOR UPDATE', [expectedProjectId]);
    if (!project.rows[0]) throw new PhaseConflict('Projeto do documento nao encontrado.');
  }
  const { rows } = await db.query('SELECT * FROM documents WHERE id=$1 FOR UPDATE', [id]);
  const doc = rows[0];
  if (!doc || String(doc.project_id || '') !== String(expectedProjectId || '') || String(doc.organization_id) !== expectedOrganizationId) throw new PhaseConflict('Documento mudou ou nao esta mais disponivel.');
  return doc;
}

function evidence(doc: any) {
  return {
    title: doc.title, category: doc.category, fileName: doc.file_name, fileUrl: doc.file_url,
    contentSha256: doc.content_sha256, versionNumber: doc.version_number,
    projectPhaseId: doc.project_phase_id, isClientVisible: doc.is_client_visible,
    approvalStatus: doc.approval_status, approvedBy: doc.approved_by, approvedAt: doc.approved_at,
    clientApprovalStatus: doc.client_approval_status, clientApprovalVerified: doc.client_approval_verified,
    clientApprovedBy: doc.client_approved_by, clientApprovedAt: doc.client_approved_at,
    note: doc.storage_key ? 'Hash de arquivo local; integridade depende do banco e armazenamento.' : 'Link externo; conteudo nao armazenado nem verificado.',
  };
}

async function event(db: PoolClient, doc: any, actorId: string, type: string, reason: string | null) {
  await db.query(`INSERT INTO document_acceptance_events (id,organization_id,project_id,document_id,actor_id,event_type,reason,snapshot)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb)`,
    [randomUUID(), doc.organization_id, doc.project_id, doc.id, actorId, type, reason, JSON.stringify(evidence(doc))]);
}

export async function acceptDocument(db: PoolClient, id: string, projectId: string, organizationId: string, actorId: string) {
  const doc = await lockDocument(db, id, projectId, organizationId);
  if (!doc.is_client_visible || doc.approval_status !== 'approved') throw new PhaseConflict('Documento precisa estar visivel e aprovado internamente.');
  if (doc.client_approval_status === 'approved') throw new PhaseConflict('Documento ja possui aceite. Para revisao, procure o gestor.');
  if (doc.storage_key) {
    try { await readVerifiedDocument(doc.storage_key, doc.content_sha256); }
    catch { throw new PhaseConflict('Arquivo local indisponivel ou com integridade comprometida.'); }
  }
  await event(db, doc, actorId, 'client_accepted', null);
  await db.query(`UPDATE documents SET client_approval_status='approved',client_approval_verified=true,
    client_approved_by=$1,client_approved_at=NOW(),updated_at=NOW() WHERE id=$2`, [actorId,id]);
}

export async function requestDocumentReview(db: PoolClient, id: string, projectId: string | null, organizationId: string, actorId: string, reason: unknown) {
  const clean = typeof reason === 'string' ? reason.trim() : '';
  if (clean.length < 10 || clean.length > 1000) {
    const error = new Error('Informe uma justificativa entre 10 e 1000 caracteres.') as Error & { statusCode: number };
    error.statusCode = 400; throw error;
  }
  const doc = await lockDocument(db, id, projectId, organizationId);
  if (doc.client_approval_status !== 'approved') throw new PhaseConflict('Documento nao possui aceite do cliente a revisar.');
  await event(db, doc, actorId, 'review_requested', clean);
  await db.query(`UPDATE documents SET client_approval_status='pending',client_approval_verified=false,client_approved_by=NULL,
    client_approved_at=NULL,approval_status='pending',approved_by=NULL,approved_at=NULL,updated_at=NOW() WHERE id=$1`, [id]);
}
