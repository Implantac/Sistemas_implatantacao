// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { randomUUID, createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { reconcileDocuments, reconciliationHasIssues } from '../../services/documentReconciliation';

let root: string;
const hash = (data: string) => createHash('sha256').update(data).digest('hex');
const ref = (id: string, key: string, data: string) => ({ id, storageKey: key, sha256: hash(data), fileSize: Buffer.byteLength(data) });
beforeEach(async () => { root = await fs.mkdtemp(path.resolve('tmp-document-audit-')); await fs.chmod(root, 0o700); });
afterEach(async () => { await fs.rm(root, { recursive: true, force: true }); });

describe('conferencia de documentos privados (somente leitura)', () => {
  it('confere conteudo e sinaliza divergencia, ausencia, permissoes e arquivo orfao sem alterar arquivos', async () => {
    const good = randomUUID(), corrupt = randomUUID(), missing = randomUUID(), insecure = randomUUID(), orphan = randomUUID();
    await fs.writeFile(path.join(root,good),'ok',{mode:0o600});
    await fs.writeFile(path.join(root,corrupt),'xx',{mode:0o600});
    await fs.writeFile(path.join(root,insecure),'ok',{mode:0o644});
    await fs.writeFile(path.join(root,orphan),'nao apagar',{mode:0o600});
    const before = await fs.readdir(root);
    const report=await reconcileDocuments(root,[ref('good',good,'ok'),ref('bad',corrupt,'ab'),ref('missing',missing,'x'),ref('insecure',insecure,'ok')]);
    expect(report.verifiedCount).toBe(1);
    expect(report.issues).toEqual(expect.arrayContaining([{documentId:'bad',problem:'hash_mismatch'},{documentId:'missing',problem:'missing'},{documentId:'insecure',problem:'unsafe_permissions'}]));
    expect(report.orphanCandidates).toEqual([orphan]); expect(reconciliationHasIssues(report)).toBe(true);
    expect(await fs.readdir(root)).toEqual(before); expect(await fs.readFile(path.join(root,orphan),'utf8')).toBe('nao apagar');
  });
  it('nao segue links simbolicos, nao aceita nomes maliciosos e detecta entradas inesperadas', async () => {
    const link=randomUUID(); await fs.symlink('/etc/passwd',path.join(root,link));
    await fs.mkdir(path.join(root,'outro-diretorio'));
    const report=await reconcileDocuments(root,[ref('link',link,'x'),ref('path','../fora','x')]);
    expect(report.issues).toEqual(expect.arrayContaining([{documentId:'link',problem:'not_regular'},{documentId:'path',problem:'invalid_reference'}]));
    expect(report.unexpectedEntryCount).toBe(1);
    await expect(reconcileDocuments(path.join(root,link),[])).rejects.toThrow();
  });
  it('sinaliza referencias incompletas sem chave ou sem hash', async () => {
    const report=await reconcileDocuments(root,[{id:'sem-chave',storageKey:null,sha256:hash('x'),fileSize:1},{id:'sem-hash',storageKey:randomUUID(),sha256:null,fileSize:1}]);
    expect(report.issues).toEqual([{documentId:'sem-chave',problem:'invalid_reference'},{documentId:'sem-hash',problem:'invalid_reference'}]);
  });
  it('diferencia armazenamento ausente vazio de registro com arquivo ausente', async () => {
    const missing=path.join(root,'nao-existe');
    const empty=await reconcileDocuments(missing,[]); expect(empty.rootMissing).toBe(true); expect(reconciliationHasIssues(empty)).toBe(false);
    const notEmpty=await reconcileDocuments(missing,[ref('id',randomUUID(),'a')]); expect(notEmpty.issues).toEqual([{documentId:'id',problem:'missing'}]);
  });
  it('marca tamanho divergente e permissao insegura da pasta', async () => {
    const key=randomUUID(); await fs.writeFile(path.join(root,key),'hello',{mode:0o600}); await fs.chmod(root,0o755);
    const report=await reconcileDocuments(root,[ref('id',key,'x')]);
    expect(report.unsafeDirectoryPermissions).toBe(true); expect(report.issues).toEqual([{documentId:'id',problem:'size_mismatch'}]);
  });
});
