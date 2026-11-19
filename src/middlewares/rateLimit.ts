import { Request, Response, NextFunction } from 'express';

type RateWindow = {
  count: number;
  start: number;
};

const windows: Map<string, RateWindow> = new Map();

const isLoopbackIp = (ip: string | undefined) =>
  ip === '127.0.0.1' ||
  ip === '::1' ||
  ip === '::ffff:127.0.0.1';

const normalizeIp = (ip: string | undefined) => {
  if (isLoopbackIp(ip)) {
    return 'loopback';
  }

  return ip || 'unknown';
};

function cleanupExpired(windowMs: number) {
  const now = Date.now();
  for (const [key, w] of windows) {
    if (now - w.start > windowMs) windows.delete(key);
  }
}

function createLimiter(maxRequests: number, windowMs: number, keyPrefix = '') {
  return (req: Request, res: Response, next: NextFunction) => {
    if (process.env.NODE_ENV !== 'production' && isLoopbackIp(req.ip)) {
      next();
      return;
    }

    const key = `${keyPrefix}:${normalizeIp(req.ip)}`;
    const now = Date.now();
    const w = windows.get(key);

    if (!w || now - w.start > windowMs) {
      windows.set(key, { count: 1, start: now });
    } else {
      w.count += 1;
      windows.set(key, w);
      if (w.count > maxRequests) {
        res.status(429).json({ success: false, message: 'Muitas requisicoes. Tente novamente mais tarde.', code: 'TOO_MANY_REQUESTS' });
        return;
      }
    }

    // Limpeza periódica com baixo custo
    if (Math.random() < 0.01) cleanupExpired(windowMs);

    next();
  };
}

// Limitador padrão da API: 100 req / minuto
export const apiLimiter = createLimiter(100, 60 * 1000, 'api');

// Limitador de login: 6 tentativas / 15 minutos
export const loginLimiter = createLimiter(6, 15 * 60 * 1000, 'login');

// Limitador de consulta CNPJ: 20 req / minuto por IP
export const cnpjLimiter = createLimiter(20, 60 * 1000, 'cnpj');

export default { apiLimiter, loginLimiter, cnpjLimiter };
