import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../services/api';

describe('transferência autenticada no navegador', () => {
  beforeEach(() => localStorage.setItem('token', 'test.jwt.token'));
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); localStorage.clear(); });

  it('envia arquivo e fase em multipart sem forçar Content-Type', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'doc' }) });
    vi.stubGlobal('fetch', fetchMock);
    const file = new File(['conteudo'], 'prova.txt', { type: 'text/plain' });
    await api.platform.uploadDocument({ organizationId: 'org', projectId: 'projeto', projectPhaseId: 'fase', file, isClientVisible: true });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.get('Authorization')).toBe('Bearer test.jwt.token');
    expect(init.headers.has('Content-Type')).toBe(false);
    expect(init.body.get('projectPhaseId')).toBe('fase');
    expect(init.body.get('file')).toBe(file);
  });

  it('baixa via fetch autenticado em vez de navegar sem credenciais', async () => {
    const blob = new Blob(['arquivo']);
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, blob: async () => blob });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = vi.fn(() => 'blob:test');
      static revokeObjectURL = vi.fn();
    });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await api.platform.downloadLocalDocument('doc-1', 'arquivo.txt');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/platform/documents/doc-1/download');
    expect(init.headers.get('Authorization')).toBe('Bearer test.jwt.token');
    expect(click).toHaveBeenCalledOnce();
  });
});
