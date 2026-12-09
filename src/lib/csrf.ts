// Geração de bytes aleatórios compatível com navegador
function randomBytes(length: number): string {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

// Armazenamento em memória para tokens CSRF (em produção, use Redis ou banco)
const csrfTokens = new Map<string, { token: string; expires: number }>();

// Configuração do token CSRF
const TOKEN_LENGTH = 32;
const TOKEN_EXPIRY = 60 * 60 * 1000; // 1 hora

/**
 * Gera um token CSRF criptograficamente seguro
 */
export function generateCSRFToken(): string {
  return randomBytes(TOKEN_LENGTH);
}

/**
 * Armazena o token CSRF com o identificador da sessão
 */
export function storeCSRFToken(sessionId: string): string {
  const token = generateCSRFToken();
  const expires = Date.now() + TOKEN_EXPIRY;

  csrfTokens.set(sessionId, { token, expires });

  // Remove tokens expirados
  cleanupExpiredTokens();

  return token;
}

/**
 * Valida o token CSRF da sessão
 */
export function validateCSRFToken(sessionId: string, token: string): boolean {
  const stored = csrfTokens.get(sessionId);

  if (!stored) {
    return false;
  }

  // Verifica se o token expirou
  if (Date.now() > stored.expires) {
    csrfTokens.delete(sessionId);
    return false;
  }

  // Verifica se o token corresponde ao armazenado
  if (stored.token !== token) {
    return false;
  }

  // O token é válido; remove após o uso único
  csrfTokens.delete(sessionId);
  return true;
}

/**
 * Obtém informações do token CSRF para depuração (não expor em produção)
 */
export function getCSRFTokenInfo(sessionId: string): { token: string; expires: number } | null {
  return csrfTokens.get(sessionId) || null;
}

/**
 * Remove tokens expirados
 */
function cleanupExpiredTokens(): void {
  const now = Date.now();
  for (const [sessionId, data] of csrfTokens.entries()) {
    if (now > data.expires) {
      csrfTokens.delete(sessionId);
    }
  }
}

/**
 * Obtém o token CSRF dos cabeçalhos ou do corpo da requisição
 */
export function extractCSRFToken(request: Request): string | null {
  // Verifica primeiro os cabeçalhos
  const headerToken = request.headers.get('x-csrf-token') ||
                     request.headers.get('csrf-token') ||
                     request.headers.get('x-xsrf-token');

  if (headerToken) {
    return headerToken;
  }

  // Verifica o corpo para dados de formulário
  try {
    const body = request.body as any;
    if (body && typeof body === 'object') {
      return body._csrf || body.csrf_token || body.xsrf_token || null;
    }
  } catch {
    // Ignora erros de parsing
  }

  return null;
}

/**
 * Função de middleware para proteção CSRF
 */
export function csrfProtection(sessionId: string, token: string): boolean {
  return validateCSRFToken(sessionId, token);
}
