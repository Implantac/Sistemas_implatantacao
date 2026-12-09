import { createHash, randomUUID } from 'node:crypto';
import { constants as fsConstants, promises as fs } from 'node:fs';
import path from 'node:path';
import multer from 'multer';

const MAX_SIZE = 10 * 1024 * 1024;
const storagePath = () => path.resolve(process.env.PRIVATE_DOCUMENT_DIR || 'private-storage/documents');
export const privateDocumentUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_SIZE, files: 1, fields: 12, fieldSize: 4096 } }).single('file');

export class DocumentStorageError extends Error {
  constructor(message: string, public statusCode = 400) { super(message); }
}

export function assertStorageEnabled() {
  // The local filesystem is intentionally not offered as a production object store.
  if (process.env.NODE_ENV === 'production') throw new DocumentStorageError('Armazenamento local nao habilitado em producao.', 503);
}

export function validatePrivateDocument(file: Express.Multer.File | undefined) {
  if (!file || !file.buffer?.length) throw new DocumentStorageError('Selecione um arquivo nao vazio.');
  const name = path.basename(file.originalname.replace(/\\/g, '/')).replace(/[\x00-\x1f\x7f]/g, '_').slice(0, 180);
  const extension = path.extname(name).toLowerCase();
  const bytes = file.buffer;
  const png = bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  let mime: string;
  if (extension === '.pdf' && bytes.subarray(0, 5).toString('ascii') === '%PDF-') mime = 'application/pdf';
  else if (extension === '.png' && png) mime = 'image/png';
  else if (['.jpg', '.jpeg'].includes(extension) && jpeg) mime = 'image/jpeg';
  else if (['.txt', '.csv'].includes(extension)) {
    try {
      const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      if (decoded.includes('\0')) throw new Error('NUL');
    } catch { throw new DocumentStorageError('Arquivo de texto deve conter UTF-8 valido, sem bytes nulos.'); }
    mime = extension === '.csv' ? 'text/csv' : 'text/plain';
  } else throw new DocumentStorageError('Formato nao permitido ou conteudo divergente. Use PDF, PNG, JPEG, TXT ou CSV.');
  return { name: name || `documento${extension}`, mime, size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
}

export async function storePrivateDocument(bytes: Buffer): Promise<string> {
  assertStorageEnabled();
  const dir = storagePath();
  await fs.mkdir(dir, { recursive: true, mode: 0o700 });
  // Workspaces can restore directory modes with broader permissions.
  await fs.chmod(dir, 0o700);
  const key = randomUUID();
  await fs.writeFile(path.join(dir, key), bytes, { mode: 0o600, flag: 'wx' });
  return key;
}

function keyPath(key: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(key)) throw new DocumentStorageError('Chave de arquivo invalida.', 409);
  return path.join(storagePath(), key);
}
export async function removePrivateDocument(key: string) { await fs.unlink(keyPath(key)); }

export async function readVerifiedDocument(key: string, expectedSha256: string): Promise<Buffer> {
  assertStorageEnabled();
  const fd = await fs.open(keyPath(key), fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
  try {
    const stats = await fd.stat();
    if (!stats.isFile() || stats.size > MAX_SIZE) throw new DocumentStorageError('Arquivo invalido ou excede o limite.', 409);
    const bytes = await fd.readFile();
    const hash = createHash('sha256').update(bytes).digest('hex');
    if (hash !== expectedSha256) throw new DocumentStorageError('Integridade do arquivo comprometida; download bloqueado.', 409);
    return bytes;
  } finally { await fd.close(); }
}
