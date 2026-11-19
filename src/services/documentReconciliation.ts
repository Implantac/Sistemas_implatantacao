import { createHash } from 'node:crypto';
import { constants, promises as fs } from 'node:fs';
import path from 'node:path';

const keyPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MAX_BYTES = 10 * 1024 * 1024;
export type StoredDocumentReference = { id: string; storageKey: string | null; sha256: string | null; fileSize: number | null };
type Issue = { documentId: string; problem: 'invalid_reference' | 'missing' | 'not_regular' | 'oversized' | 'size_mismatch' | 'hash_mismatch' | 'unsafe_permissions' | 'unreadable' | 'changed_during_scan' };
export type DocumentReconciliationReport = {
  rootMissing: boolean;
  unsafeDirectoryPermissions: boolean;
  referencedCount: number;
  verifiedCount: number;
  issues: Issue[];
  orphanCandidates: string[];
  unexpectedEntryCount: number;
};

/** Read-only diagnostic. It never deletes or repairs anything. Quiesce writers first. */
export async function reconcileDocuments(rootPath: string, records: StoredDocumentReference[]): Promise<DocumentReconciliationReport> {
  const root = path.resolve(rootPath);
  const report: DocumentReconciliationReport = { rootMissing: false, unsafeDirectoryPermissions: false, referencedCount: records.length, verifiedCount: 0, issues: [], orphanCandidates: [], unexpectedEntryCount: 0 };
  let directory: Awaited<ReturnType<typeof fs.lstat>>;
  try { directory = await fs.lstat(root); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    report.rootMissing = true;
    for (const record of records) report.issues.push({ documentId: record.id, problem: 'missing' });
    return report;
  }
  if (!directory.isDirectory() || directory.isSymbolicLink()) throw new Error('Diretorio de armazenamento invalido ou simbolico.');
  report.unsafeDirectoryPermissions = (directory.mode & 0o077) !== 0;
  const references = new Set(records.map((record) => record.storageKey));
  const entries = await fs.readdir(root, { withFileTypes: true });
  for (const entry of entries) {
    if (!references.has(entry.name)) {
      if (keyPattern.test(entry.name) && entry.isFile()) report.orphanCandidates.push(entry.name);
      else report.unexpectedEntryCount++;
    }
  }
  for (const record of records) {
    const fail = (problem: Issue['problem']) => report.issues.push({ documentId: record.id, problem });
    if (typeof record.storageKey !== 'string' || !keyPattern.test(record.storageKey) || !/^[0-9a-f]{64}$/.test(record.sha256 || '')) { fail('invalid_reference'); continue; }
    let fd: Awaited<ReturnType<typeof fs.open>> | undefined;
    try {
      fd = await fs.open(path.join(root, record.storageKey), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      const stat = await fd.stat();
      if (!stat.isFile()) { fail('not_regular'); continue; }
      if (stat.size > MAX_BYTES) { fail('oversized'); continue; }
      if ((stat.mode & 0o077) !== 0) { fail('unsafe_permissions'); continue; }
      if (record.fileSize !== null && Number(record.fileSize) !== stat.size) { fail('size_mismatch'); continue; }
      const hash = createHash('sha256');
      const buffer = Buffer.alloc(64 * 1024);
      let total = 0;
      while (total <= MAX_BYTES) {
        const { bytesRead } = await fd.read(buffer, 0, Math.min(buffer.length, MAX_BYTES + 1 - total), null);
        if (!bytesRead) break;
        total += bytesRead;
        hash.update(buffer.subarray(0, bytesRead));
      }
      if (total > MAX_BYTES) { fail('oversized'); continue; }
      const after = await fd.stat();
      if (total !== stat.size || after.size !== stat.size || after.mtimeMs !== stat.mtimeMs || after.ctimeMs !== stat.ctimeMs) { fail('changed_during_scan'); continue; }
      if (hash.digest('hex') !== record.sha256) { fail('hash_mismatch'); continue; }
      report.verifiedCount++;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      fail(code === 'ENOENT' ? 'missing' : code === 'ELOOP' || code === 'EISDIR' ? 'not_regular' : 'unreadable');
    } finally { if (fd) await fd.close(); }
  }
  report.orphanCandidates.sort();
  return report;
}

export function reconciliationHasIssues(report: DocumentReconciliationReport) {
  return report.unsafeDirectoryPermissions || report.issues.length > 0 || report.orphanCandidates.length > 0 || report.unexpectedEntryCount > 0;
}
