import type { Request } from 'express';

export interface RequestAuditContext {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export const getRequestAuditContext = (req: Request): RequestAuditContext => ({
  ipAddress: req.ip || null,
  userAgent: req.get('user-agent') || null,
});

