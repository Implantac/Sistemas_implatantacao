import type { Request } from 'express';
import type { AuthenticatedUserPayload, AuthPayload } from './index';
import type { JwtPayload } from './api';

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUserPayload | AuthPayload | JwtPayload;
      organizationId?: string;
    }
  }
}

export {};
