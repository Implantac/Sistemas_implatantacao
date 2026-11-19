import { query } from '../lib/database';
import type { AuthPayload, PermissionName, Role } from '../types';

// Business logic for RBAC
export const hasPermission = (user: AuthPayload | null, permission: PermissionName): boolean => {
  return user?.permissions?.includes(permission) || false;
};

export const syncUserPermissionsToJWT = async (userId: string): Promise<string[]> => {
  const { rows } = await query(`
    SELECT DISTINCT p.name 
    FROM permissions p
    JOIN role_permissions rp ON p.id = rp.permission_id
    JOIN user_roles ur ON rp.role_id = ur.role_id
    WHERE ur.user_id = $1
  `, [userId]);
  return rows.map((row: any) => row.name);
};

export const grantSuperAdmin = async (userId: string): Promise<void> => {
  const superAdminRole = await query('SELECT id FROM roles WHERE name = $1', ['super_admin']);
  if (superAdminRole.rows[0]) {
    await query(`
      INSERT INTO user_roles (user_id, role_id) 
      VALUES ($1, $2) 
      ON CONFLICT DO NOTHING
    `, [userId, superAdminRole.rows[0].id]);
  }
};

export const getUserTenantRoles = async (userId: string, tenantId: string): Promise<Role[]> => {
  const { rows } = await query(`
    SELECT r.* FROM roles r
    JOIN user_roles ur ON r.id = ur.role_id
    WHERE ur.user_id = $1 AND (r.tenant_id = $2 OR r.tenant_id IS NULL)
  `, [userId, tenantId]);
  return rows;
};

export const auditAccessAttempt = async (userId: string, permission: string, granted: boolean, tenantId: string) => {
  await query(`
    INSERT INTO audit_logs (user_id, company_id, organization_id, action, resource, resource_id, details, ip_address, user_agent, timestamp)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
  `, [
    userId,
    tenantId,
    tenantId,
    granted ? 'access_granted' : 'access_denied',
    'rbac',
    permission,
    JSON.stringify({ permission, granted }),
    null,
    null
  ]);
};

