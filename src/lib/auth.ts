import type { Request } from 'express';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from './authConfig';
import { query } from './database';
import type { AuthPayload } from '../types';

const JWT_SECRET = getJwtSecret();

export interface AuthenticatedUserPayload {
  id: string;
  email?: string;
  name?: string;
  role?: string;
  companyId?: string;
  organizationId?: string;
}

const normalizePermissionList = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.filter((entry): entry is string => typeof entry === 'string');
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed)
        ? parsed.filter((entry): entry is string => typeof entry === 'string')
        : [];
    } catch {
      return [];
    }
  }
  return [];
};

async function getUserPermissions(userId: string): Promise<string[]> {
  const { rows } = await query(`
    SELECT DISTINCT p.name 
    FROM permissions p
    JOIN role_permissions rp ON p.id = rp.permission_id
    JOIN user_roles ur ON rp.role_id = ur.role_id
    WHERE ur.user_id = $1
  `, [userId]);
  return rows.map((row: any) => row.name);
}

async function getUserEffectivePermissions(userId: string) {
  const perms = await getUserPermissions(userId);
  const { rows } = await query(`
    SELECT
      u.id,
      u.name,
      u.email,
      u.role,
      u.avatar,
      COALESCE(u.company_id::text, 'saas_company') AS "companyId",
      COALESCE(u.organization_id::text, u.company_id::text) AS "organizationId",
      COALESCE(u.organization_id::text, u.company_id::text, 'saas_company') AS "tenantId",
      COALESCE(u.permissions, '[]'::jsonb) AS permissions,
      u.is_active AS "isActive",
      u.last_login AS "lastLogin",
      u.phone,
      u.department,
      u.birth_date AS "birthDate",
      u.created_at AS "createdAt",
      u.updated_at AS "updatedAt"
    FROM users u
    WHERE u.id = $1
  `, [userId]);
  if (rows.length === 0) throw new Error('User not found');
  const user = rows[0];
  const directPermissions = normalizePermissionList(user.permissions);
  return {
    ...user,
    permissions: directPermissions,
    effectivePermissions: Array.from(new Set([...directPermissions, ...perms]))
  };
}

export const extractAuthenticatedUser = async (req: Request): Promise<AuthPayload | null> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return null;
    }

    const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
    if (!decoded?.id) {
      return null;
    }

    const userWithPerms = await getUserEffectivePermissions(decoded.id);
    return {
      ...decoded,
      permissions: userWithPerms.effectivePermissions,
      tenantId: userWithPerms.tenantId || decoded.companyId || '',
      tenantIds: decoded.role === 'super_admin' ? ['*'] : [userWithPerms.tenantId || decoded.companyId || ''].filter(Boolean) as string[]
    };

  } catch {
    return null;
  }
};

