interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
}

interface RateLimitEntry {
  attempts: number;
  resetTime: number;
}

class RateLimiter {
  private limits: Map<string, RateLimitEntry> = new Map();

  constructor(private config: RateLimitConfig) {}

  getConfig(): RateLimitConfig {
    return this.config;
  }

  isAllowed(key: string): boolean {
    const now = Date.now();
    const entry = this.limits.get(key);

    if (!entry || now > entry.resetTime) {
      // Reinicia a janela ou cria uma nova entrada
      this.limits.set(key, {
        attempts: 1,
        resetTime: now + this.config.windowMs
      });
      return true;
    }

    if (entry.attempts >= this.config.maxAttempts) {
      return false;
    }

    entry.attempts++;
    return true;
  }

  getRemainingAttempts(key: string): number {
    const entry = this.limits.get(key);
    if (!entry) return this.config.maxAttempts;

    const now = Date.now();
    if (now > entry.resetTime) {
      return this.config.maxAttempts;
    }

    return Math.max(0, this.config.maxAttempts - entry.attempts);
  }

  getResetTime(key: string): number {
    const entry = this.limits.get(key);
    return entry?.resetTime || 0;
  }

  clear(key: string): void {
    this.limits.delete(key);
  }
}

// Limitadores para operações diferentes
export const rateLimiters = {
  login: new RateLimiter({ maxAttempts: 5, windowMs: 15 * 60 * 1000 }), // 5 tentativas a cada 15 minutos
  api: new RateLimiter({ maxAttempts: 100, windowMs: 60 * 1000 }), // 100 requisições por minuto
  passwordReset: new RateLimiter({ maxAttempts: 3, windowMs: 60 * 60 * 1000 }), // 3 tentativas por hora
};

// Funções utilitárias
export const checkRateLimit = (type: keyof typeof rateLimiters, key: string): boolean => {
  return rateLimiters[type].isAllowed(key);
};

export const getRateLimitInfo = (type: keyof typeof rateLimiters, key: string) => {
  const limiter = rateLimiters[type];
  return {
    remaining: limiter.getRemainingAttempts(key),
    resetTime: limiter.getResetTime(key),
    maxAttempts: limiter.getConfig().maxAttempts
  };
};
