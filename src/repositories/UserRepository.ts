import type { PoolClient } from 'pg';
import bcrypt from 'bcrypt';
import { BaseRepository, type QueryOptions } from './BaseRepository';
import type { User } from '../types';

export class UserRepository extends BaseRepository {
  constructor() {
    super('users');
  }

  async findAll(organizationId: string, opts: QueryOptions = {}): Promise<User[]> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { clause } = this.buildPagination(opts);
    const orderBy = this.buildOrderBy({ orderBy: 'u.created_at', orderDirection: 'DESC', ...opts });

    const { rows } = await this.exec<User>(
      `SELECT u.id, u.name, u.email, u.role, u.avatar,
              COALESCE(u.company_id::text, 'saas_company') AS "companyId",
              COALESCE(u.organization_id::text, u.company_id::text) AS "organizationId",
              u.access_scope AS "accessScope",
              COALESCE(u.permissions::jsonb, '[]'::jsonb) AS permissions,
              u.is_active AS "isActive", u.last_login AS "lastLogin",
              u.phone, u.department, u.birth_date AS "birthDate",
              u.created_at AS "createdAt", u.updated_at AS "updatedAt",
              c.name AS "companyName"
       FROM users u
       LEFT JOIN companies c ON c.id = u.company_id
       WHERE u.organization_id = $1
       ORDER BY u.created_at DESC
       ${clause}`,
      [orgId],
      orgId,
      'UserRepository.findAll'
    );
    return rows;
  }

  async count(organizationId: string): Promise<number> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rows } = await this.exec<{ count: number }>(
      'SELECT COUNT(*)::int AS count FROM users WHERE organization_id = $1',
      [orgId],
      orgId,
      'UserRepository.count'
    );
    return Number(rows[0]?.count || 0);
  }

  async findById(id: string, organizationId: string, client?: PoolClient): Promise<User | null> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rows } = await this.exec<User>(
      `SELECT u.id, u.name, u.email, u.role, u.avatar,
              COALESCE(u.company_id::text, 'saas_company') AS "companyId",
              COALESCE(u.organization_id::text, u.company_id::text) AS "organizationId",
              u.access_scope AS "accessScope",
              COALESCE(u.permissions::jsonb, '[]'::jsonb) AS permissions,
              u.is_active AS "isActive", u.last_login AS "lastLogin",
              u.phone, u.department, u.birth_date AS "birthDate",
              u.created_at AS "createdAt", u.updated_at AS "updatedAt",
              c.name AS "companyName"
       FROM users u
       LEFT JOIN companies c ON c.id = u.company_id
       WHERE u.id = $1 AND u.organization_id = $2
       LIMIT 1`,
      [id, orgId],
      orgId,
      'UserRepository.findById',
      client
    );
    return rows[0] || null;
  }

  async findByEmail(email: string): Promise<(User & { password: string }) | null> {
    const { rows } = await this.exec<User & { password: string }>(
      `SELECT u.id, u.name, u.email, u.password, u.role, u.avatar,
              COALESCE(u.company_id::text, 'saas_company') AS "companyId",
              COALESCE(u.organization_id::text, u.company_id::text) AS "organizationId",
              u.access_scope AS "accessScope",
              COALESCE(u.permissions::jsonb, '[]'::jsonb) AS permissions,
              u.is_active AS "isActive", u.last_login AS "lastLogin",
              u.phone, u.department, u.birth_date AS "birthDate",
              u.created_at AS "createdAt", u.updated_at AS "updatedAt"
       FROM users u
       WHERE u.email = $1
       LIMIT 1`,
      [email.toLowerCase()],
      'saas_company'
    );
    return rows[0] || null;
  }

  async create(data: Omit<User, 'id' | 'createdAt' | 'updatedAt'> & { password: string }, organizationId: string, client?: PoolClient): Promise<User> {
    const orgId = this.normalizeOrganizationId(organizationId, data.organizationId);
    const hashedPassword = await bcrypt.hash(data.password, 10);

    const { rows } = await this.exec<User>(
      `INSERT INTO users (name, email, password, role, avatar, company_id, organization_id,
                          access_scope, permissions, is_active, phone, department, birth_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING id, name, email, role, avatar,
                 COALESCE(company_id::text, 'saas_company') AS "companyId",
                 COALESCE(organization_id::text, company_id::text) AS "organizationId",
                 access_scope AS "accessScope",
                 COALESCE(permissions::jsonb, '[]'::jsonb) AS permissions,
                 is_active AS "isActive", last_login AS "lastLogin",
                 phone, department, birth_date AS "birthDate",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [data.name, data.email.toLowerCase(), hashedPassword, data.role, data.avatar || null,
       data.companyId || orgId, orgId, data.accessScope || 'internal',
       JSON.stringify(data.permissions || []), data.isActive !== false, data.phone || null,
       data.department || null, data.birthDate || null],
      orgId,
      'UserRepository.create',
      client
    );
    return rows[0];
  }

  async update(id: string, data: Partial<User> & { password?: string }, organizationId: string, client?: PoolClient): Promise<User | null> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.name !== undefined) { fields.push(`name = $${idx++}`); values.push(data.name); }
    if (data.email !== undefined) { fields.push(`email = $${idx++}`); values.push(data.email.toLowerCase()); }
    if (data.role !== undefined) { fields.push(`role = $${idx++}`); values.push(data.role); }
    if (data.avatar !== undefined) { fields.push(`avatar = $${idx++}`); values.push(data.avatar); }
    if (data.companyId !== undefined) { fields.push(`company_id = $${idx++}`); values.push(data.companyId); }
    if (data.accessScope !== undefined) { fields.push(`access_scope = $${idx++}`); values.push(data.accessScope); }
    if (data.permissions !== undefined) { fields.push(`permissions = $${idx++}`); values.push(JSON.stringify(data.permissions)); }
    if (data.isActive !== undefined) { fields.push(`is_active = $${idx++}`); values.push(data.isActive); }
    if (data.phone !== undefined) { fields.push(`phone = $${idx++}`); values.push(data.phone); }
    if (data.department !== undefined) { fields.push(`department = $${idx++}`); values.push(data.department); }
    if (data.birthDate !== undefined) { fields.push(`birth_date = $${idx++}`); values.push(data.birthDate); }
    if (data.password) {
      const hashed = await bcrypt.hash(data.password, 10);
      fields.push(`password = $${idx++}`);
      values.push(hashed);
    }

    if (fields.length === 0) return this.findById(id, orgId, client);

    values.push(id, orgId);
    const { rows } = await this.exec<User>(
      `UPDATE users
       SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${idx++} AND organization_id = $${idx}
       RETURNING id, name, email, role, avatar,
                 COALESCE(company_id::text, 'saas_company') AS "companyId",
                 COALESCE(organization_id::text, company_id::text) AS "organizationId",
                 access_scope AS "accessScope",
                 COALESCE(permissions::jsonb, '[]'::jsonb) AS permissions,
                 is_active AS "isActive", last_login AS "lastLogin",
                 phone, department, birth_date AS "birthDate",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      values,
      orgId,
      'UserRepository.update',
      client
    );
    return rows[0] || null;
  }

  async delete(id: string, organizationId: string, client?: PoolClient): Promise<boolean> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rowCount } = await this.exec(
      'DELETE FROM users WHERE id = $1 AND organization_id = $2',
      [id, orgId],
      orgId,
      'UserRepository.delete',
      client
    );
    return (rowCount || 0) > 0;
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.exec(
      'UPDATE users SET last_login = NOW() WHERE id = $1',
      [id],
      'saas_company'
    );
  }

  async existsEmail(email: string, excludeId?: string, client?: PoolClient): Promise<boolean> {
    const sql = excludeId
      ? 'SELECT 1 FROM users WHERE email = $1 AND id <> $2 LIMIT 1'
      : 'SELECT 1 FROM users WHERE email = $1 LIMIT 1';
    const params = excludeId ? [email.toLowerCase(), excludeId] : [email.toLowerCase()];
    const { rows } = await this.exec(sql, params, 'saas_company', undefined, client);
    return rows.length > 0;
  }
}

