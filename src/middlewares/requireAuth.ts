import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../lib/authConfig';
import { unauthorized, forbidden } from '../utils/ApiResponse';
import type { JwtPayload } from '../types/api';
import { logError } from '../config/logger';
import { isTokenBlocked } from '../lib/tokenBlocklist';

const JWT_SECRET = getJwtSecret();

export interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

const PUBLIC_PATHS = [
  // Pode vir tanto como `/auth/login` quanto como `/api/v1/auth/login`
  { method: 'POST', pattern: /^(\/api\/v1)?\/auth\/login$/ },
  { method: 'POST', pattern: /^(\/api\/v1)?\/auth\/register$/ },
  { method: 'GET', pattern: /^(\/api\/v1)?\/health$/ },
  { method: 'GET', pattern: /^(\/api\/v1)?\/cnpj\/[^/]+$/ },
  { method: 'POST', pattern: /^(\/api\/v1)?\/auth\/forgot-password$/ },
  { method: 'POST', pattern: /^(\/api\/v1)?\/auth\/reset-password$/ },
];


function isPublicPath(method: string, url: string): boolean {
  return PUBLIC_PATHS.some(
    (p) => p.method === method && p.pattern.test(url)
  );
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  // `req.path` pode variar dependendo de como o Express montou o prefixo (ex: `/api/v1/auth/login` vs `/auth/login`).
  // Normalizamos removendo o prefixo `/api/v1` quando presente.
  const normalizedPath = req.path.replace(/^\/api\/v1/, '') || req.path;

  if (isPublicPath(req.method, normalizedPath)) {
    next();
    return;
  }


  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    unauthorized(res, 'Token de autenticacao nao fornecido');
    return;
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    unauthorized(res, 'Token de autenticacao invalido');
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }) as JwtPayload;

    if (!decoded.id) {
      forbidden(res, 'Token invalido: userId ausente');
      return;
    }

    if (!decoded.organizationId || decoded.organizationId.trim() === '') {
      logError(new Error('Token invalido: organizationId ausente'), { userId: decoded.id, path: req.path });
      forbidden(res, 'Token invalido: organizationId ausente');
      return;
    }

    if (decoded.jti && isTokenBlocked(decoded.jti)) {
      unauthorized(res, 'Token revogado');
      return;
    }

    (req as AuthenticatedRequest).user = decoded;
    req.organizationId = decoded.organizationId;
    next();
  } catch (err) {
    logError(err as Error, { context: 'jwt_verify', path: req.path });
    unauthorized(res, 'Token invalido ou expirado');
  }
}

export const authMiddleware = requireAuth;

export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as AuthenticatedRequest).user;
    if (!user) {
      unauthorized(res, 'Autenticacao necessaria');
      return;
    }
    if (!allowedRoles.includes(user.role)) {
      forbidden(res, `Papel necessario: ${allowedRoles.join(' ou ')}`);
      return;
    }
    next();
  };
}

export function requirePermission(permission: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as AuthenticatedRequest).user;
    if (!user) {
      unauthorized(res, 'Autenticacao necessaria');
      return;
    }
    const permissions = user.permissions || [];
    if (!permissions.includes(permission) && !permissions.includes('all') && user.role !== 'super_admin') {
      forbidden(res, `Permissao necessaria: ${permission}`);
      return;
    }
    next();
  };
}
