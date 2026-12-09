import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { Request } from 'express';

interface AuthPayload {
  sub: string;
  email: string;
  role: string;
  organizationId?: string;
}

type RequestWithTenant = Request & { organizationId?: string };

@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithTenant>();
    const user = request['user'] as AuthPayload | undefined;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    if (!user.organizationId) {
      throw new ForbiddenException('User not associated with any organization');
    }

    request.organizationId = user.organizationId;
    return true;
  }
}

