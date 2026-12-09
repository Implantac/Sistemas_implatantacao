import pino from 'pino';

const isDevelopment = process.env.NODE_ENV !== 'production';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: isDevelopment
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      }
    : undefined,
  base: {
    service: 'erp-saas-api',
    version: '2.0.0',
  },
});

export const getRequestLogger = (requestId: string, organizationId?: string) => {
  return logger.child({ requestId, organizationId });
};

export const logRequest = (req: { method: string; url: string; ip?: string; requestId?: string }, startTime: number) => {
  const duration = Date.now() - startTime;
  // Query values may contain credentials, reset tokens or personal data.
  const safeUrl = req.url.split('?', 1)[0].split('#', 1)[0];
  const child = req.requestId ? logger.child({ requestId: req.requestId }) : logger;
  child.info(
    { method: req.method, url: safeUrl, ip: req.ip, durationMs: duration },
    `[REQUEST] ${req.method} ${safeUrl} - ${duration}ms`
  );
};

export const logError = (error: Error, context?: Record<string, unknown>) => {
  if (context?.requestId) {
    logger.child({ requestId: context.requestId }).error({ err: error, ...context }, error.message);
  } else {
    logger.error({ err: error, ...context }, error.message);
  }
};

export const logPerformance = (operation: string, durationMs: number, metadata?: Record<string, unknown>) => {
  logger.info({ operation, durationMs, ...metadata }, `[PERF] ${operation} took ${durationMs}ms`);
};

