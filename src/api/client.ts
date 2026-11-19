import type { ApiResponse } from '../types/api';

const DEFAULT_API_BASE_URL = 'http://localhost:3001/api/v1';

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
  if (/^https?:\/\//i.test(input)) return input;
  const normalizedInput = input.replace(/^\/api(?=\/)/, '');
  return normalizedInput.startsWith('/') ? `${API_BASE_URL}${normalizedInput}` : `${API_BASE_URL}/${normalizedInput}`;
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

export async function apiFetch<T>(input: string, config: RequestConfig = {}): Promise<T> {
  const { retries = 2, ...init } = config;
  const url = resolveUrl(input);
  const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || localStorage.getItem('authToken') || localStorage.getItem('auth_token');
  const headers = new Headers(init.headers || {});

  if (!headers.has('Content-Type') && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (API_BASE_URL.startsWith('/') && headers.has('Authorization')) {
    headers.set('X-ERP-Authorization', headers.get('Authorization')!);
  }

  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, { ...init, headers });

      if (response.status === 401) {
        dispatchAuthExpired();
        throw new Error('Nao autorizado: sua sessao expirou');
      }

      const body = await parseJsonSafely(response) as ApiResponse<T>;

      if (!response.ok) {
        const message = (body as any)?.message || `Erro HTTP ${response.status}`;
        throw new Error(message);
      }

      if (body && typeof body === 'object' && 'success' in body) {
        if (!body.success) {
          throw new Error((body as any).message || 'Erro na operacao');
        }
        return (body as any).data as T;
      }

      return body as T;
    } catch (err) {
      lastError = err as Error;
      if (attempt < retries && !(err instanceof Error && err.message.includes('Nao autorizado'))) {
        await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt)));
        continue;
      }
      break;
    }
  }

  throw lastError || new Error('Falha na requisicao');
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

