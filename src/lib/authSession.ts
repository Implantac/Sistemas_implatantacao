export const AUTH_TOKEN_STORAGE_KEY = 'token';
export const AUTH_USER_STORAGE_KEY = 'authUser';
export const AUTH_EXPIRED_EVENT = 'auth:expired';

type JwtPayload = {
  exp?: number;
};

const decodeJwtPayload = (token: string): JwtPayload | null => {
  try {
    const [, payloadSegment] = token.split('.');
    if (!payloadSegment) {
      return null;
    }

    const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const normalized = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const decoded = JSON.parse(atob(normalized)) as JwtPayload;
    return decoded;
  } catch {
    return null;
  }
};

export const isJwtExpired = (token: string, skewSeconds = 30): boolean => {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) {
    return false;
  }

  const nowInSeconds = Math.floor(Date.now() / 1000);
  return payload.exp <= nowInSeconds + skewSeconds;
};

export const isValidJwtFormat = (token: string): boolean => {
  if (!token || typeof token !== 'string') {
    return false;
  }
  const parts = token.split('.');
  return parts.length === 3 && parts.every((p) => p.length > 0);
};

export const clearStoredAuthSession = () => {
  localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  localStorage.removeItem('authToken');
  localStorage.removeItem('auth_token');
  localStorage.removeItem('orgId');
  localStorage.removeItem(AUTH_USER_STORAGE_KEY);
};

export const dispatchAuthExpired = (reason = 'Sua sessão expirou. Faça login novamente.') => {
  clearStoredAuthSession();
  window.dispatchEvent(
    new CustomEvent(AUTH_EXPIRED_EVENT, {
      detail: { reason }
    })
  );
};

/** HTTP response received while checking a saved session. */
export class AuthVerificationError extends Error {
  constructor(public readonly status: number) { super('Não foi possível verificar a sessão.'); this.name = 'AuthVerificationError'; }
}
