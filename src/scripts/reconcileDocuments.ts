import { Client } from 'pg';
import path from 'node:path';
import { reconcileDocuments, reconciliationHasIssues } from '../services/documentReconciliation';

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Ferramenta local nao habilitada em producao.');
  if (process.argv.slice(2).join(' ') !== '--confirm-local-read-only') throw new Error('Use apenas --confirm-local-read-only e informe DOCUMENT_AUDIT_DATABASE_URL explicitamente.');
  const raw = process.env.DOCUMENT_AUDIT_DATABASE_URL;
  if (!raw) throw new Error('Informe DOCUMENT_AUDIT_DATABASE_URL explicitamente; a ferramenta nao escolhe um banco automaticamente.');
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error('URL de banco invalida.'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !['localhost','127.0.0.1','[::1]','::1'].includes(url.hostname) || !url.pathname || url.pathname === '/' || url.search || url.hash) {
    throw new Error('Use somente URL PostgreSQL local explicita, sem parametros adicionais.');
  }
  const client = new Client({ connectionString: raw, connectionTimeoutMillis: 5000, options: '-c default_transaction_read_only=on -c row_security=off', ssl: false });
  try {
    await client.connect();
    const { rows } = await client.query(`SELECT id::text AS id, storage_key AS "storageKey", content_sha256 AS sha256, file_size AS "fileSize"
      FROM documents WHERE storage_key IS NOT NULL OR content_sha256 IS NOT NULL ORDER BY id`);
    const root = path.resolve(process.env.PRIVATE_DOCUMENT_DIR || 'private-storage/documents');
    const report = await reconcileDocuments(root, rows);
    console.log(JSON.stringify({
      mode: 'diagnostico_somente_leitura',
      warning: 'Pause upload, revisao e demais gravacoes antes da conferencia. Candidatos a orfao nao devem ser apagados automaticamente.',
      ...report,
    }, null, 2));
    if (reconciliationHasIssues(report)) process.exitCode = 1;
  } catch (error) {
    // Do not print a database URL, connection string, SQL parameters or contents.
    console.error('Falha na conferencia; verifique conexao local, migracoes e acesso ao armazenamento.');
    process.exitCode = 2;
  } finally { await client.end().catch(() => undefined); }
}

main().catch((error: Error) => { console.error(error.message); process.exitCode = 2; });
