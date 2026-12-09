import { validate as isUUID } from 'uuid';

export function ensureUUID(id: string, field = 'id'): string {
  if (!id || !isUUID(id)) {
    throw new Error(`${field} inválido (UUID esperado)`);
  }
  return id;
}

export function uuidParam(id: string): string {
  ensureUUID(id);
  return id;
}

export function safeUUID(id: string | null | undefined, field = 'id'): string | null {
  if (!id) return null;
  return ensureUUID(id, field);
}
