import type { ApiResponse } from '../types/api';

const DEFAULT_API_BASE_URL = '/api/v1';

const normalizeApiBaseUrl = (value: string) => {
  const normalizedValue = value.trim().replace(/\/+$/, '');
  try {
    const url = new URL(normalizedValue);
    return url.toString().replace(/\/+$/, '');
  } catch {
    return normalizedValue;
  }
};

const API_BASE_URL = normalizeApiBaseUrl((import.meta as any).env?.VITE_API_BASE_URL || DEFAULT_API_BASE_URL);

const AUTH_TOKEN_STORAGE_KEY = 'token';
const AUTH_EXPIRED_EVENT = 'auth:expired';

function dispatchAuthExpired() {
  window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT, { detail: { reason: 'Sua sessao expirou. Faca login novamente.' } }));
}

function resolveUrl(input: string): string {
  if (/^[\s]*[\/\\]{2}/.test(input)) throw new Error('Destino de API não permitido');
  const normalizedInput = input.replace(/^\/api(?=\/)/, '');
  const candidate = /^https?:\/\//i.test(input)
    ? input
    : normalizedInput.startsWith('/') ? `${API_BASE_URL}${normalizedInput}` : `${API_BASE_URL}/${normalizedInput}`;
  // Compare parsed origins and normalized paths before loading or forwarding any
  // credentials. Relative inputs can otherwise escape the API via ../ or \\.
  const base = new URL(API_BASE_URL, window.location.origin);
  const target = new URL(candidate, window.location.origin);
  const basePath = base.pathname.replace(/\/+$/, '');
  if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password ||
      target.origin !== base.origin || /%2f|%5c/i.test(target.pathname) || !(target.pathname === basePath || target.pathname.startsWith(`${basePath}/`))) {
    throw new Error('Destino de API não permitido');
  }
  return candidate;
}

async function parseJsonSafely(response: Response): Promise<unknown> {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return { success: false, message: 'Resposta invalida do servidor', raw: text };
  }
}

interface RequestConfig extends RequestInit {
  retries?: number;
}

// Retry only safe reads and only for temporary failures. A write can have
// committed even when the response is lost, so never repeat it here.
const retryableStatus = (status: number) => [408, 429, 500, 502, 503, 504].includes(status);

function waitBeforeRetry(ms: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new DOMException('Requisição cancelada', 'AbortError')); return; }
    const timer = setTimeout(() => { signal?.removeEventListener('abort', abort); resolve(); }, ms);
    const abort = () => { clearTimeout(timer); signal?.removeEventListener('abort', abort); reject(new DOMException('Requisição cancelada', 'AbortError')); };
    signal?.addEventListener('abort', abort, { once: true });
  });
}

export async function apiFetch<T>(input: string, config: RequestConfig = {}): Promise<T> {
  const { retries: requestedRetries = 2, ...init } = config;
  const method = (init.method || 'GET').toUpperCase();
  const safeRead = method === 'GET' || method === 'HEAD';
  const retries = safeRead && Number.isFinite(requestedRetries) ? Math.max(0, Math.min(2, Math.floor(requestedRetries))) : 0;
  const url = resolveUrl(input);
  const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || localStorage.getItem('authToken') || localStorage.getItem('auth_token');
  const headers = new Headers(init.headers || {});

  if (!headers.has('Content-Type') && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
  if (API_BASE_URL.startsWith('/') && headers.has('Authorization')) headers.set('X-ERP-Authorization', headers.get('Authorization')!);

  for (let attempt = 0; ; attempt++) {
    let response: Response;
    try {
      // Do not forward either authorization header through an untrusted redirect.
      response = await fetch(url, { ...init, headers, redirect: 'error' });
    } catch (error) {
      if (init.signal?.aborted || (error instanceof Error && error.name === 'AbortError') || attempt >= retries) throw error;
      await waitBeforeRetry(1000 * Math.pow(2, attempt), init.signal);
      continue;
    }

    if (response.status === 401) {
      const currentToken = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || localStorage.getItem('authToken') || localStorage.getItem('auth_token');
      if (token && token === currentToken && headers.get('Authorization') === `Bearer ${token}`) dispatchAuthExpired();
      throw new Error('Nao autorizado: sua sessao expirou');
    }
    if (retryableStatus(response.status) && attempt < retries) {
      // Avoid retaining an unread response body on an abandoned attempt.
      await response.body?.cancel().catch(() => {});
      await waitBeforeRetry(1000 * Math.pow(2, attempt), init.signal);
      continue;
    }
    const body = await parseJsonSafely(response) as ApiResponse<T>;
    if (!response.ok) throw new Error((body as any)?.message || `Erro HTTP ${response.status}`);
    if (body && typeof body === 'object' && 'success' in body) {
      if (!body.success) throw new Error((body as any).message || 'Erro na operacao');
      return (body as any).data as T;
    }
    return body as T;
  }
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    localStorage.setItem('authToken', token);
  } else {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    localStorage.removeItem('authToken');
    localStorage.removeItem('auth_token');
  }
}

export function getAuthToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
}

export function clearAuth() {
  localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  localStorage.removeItem('authToken');
  localStorage.removeItem('auth_token');
  localStorage.removeItem('orgId');
  localStorage.removeItem('auth_user');
}

