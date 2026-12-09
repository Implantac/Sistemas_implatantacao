import type { PoolClient } from 'pg';
import { BaseRepository, type QueryOptions } from './BaseRepository';
import type { AuditLog } from '../types';

export class AuditLogRepository extends BaseRepository {
  constructor() {
    super('audit_logs');
  }

  async findAll(organizationId: string, opts: QueryOptions = {}): Promise<AuditLog[]> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { clause } = this.buildPagination(opts);
    const orderBy = this.buildOrderBy({ orderBy: 'timestamp', orderDirection: 'DESC', ...opts });

    const { rows } = await this.exec<AuditLog>(
      `SELECT al.id, al.user_id AS "userId", al.company_id AS "companyId",
              al.organization_id AS "organizationId",
              al.action, al.resource, al.resource_id AS "resourceId",
              al.details, al.ip_address AS "ipAddress", al.user_agent AS "userAgent",
              al.timestamp,
              u.name AS "userName", c.name AS "companyName"
       FROM audit_logs al
       LEFT JOIN users u ON al.user_id = u.id
       LEFT JOIN companies c ON al.company_id = c.id
       WHERE al.organization_id = $1
       ${orderBy}
       ${clause}`,
      [orgId],
      orgId,
      'AuditLogRepository.findAll'
    );
    return rows;
  }

  async count(organizationId: string): Promise<number> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rows } = await this.exec<{ count: number }>(
      'SELECT COUNT(*)::int AS count FROM audit_logs WHERE organization_id = $1',
      [orgId],
      orgId,
      'AuditLogRepository.count'
    );
    return Number(rows[0]?.count || 0);
  }

  async create(data: Omit<AuditLog, 'id' | 'timestamp'>, organizationId: string, client?: PoolClient): Promise<AuditLog> {
    const orgId = this.normalizeOrganizationId(organizationId, data.organizationId || undefined);
    const { rows } = await this.exec<AuditLog>(
      `INSERT INTO audit_logs (user_id, company_id, organization_id, action, resource, resource_id,
                              details, ip_address, user_agent, timestamp)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
       RETURNING id, user_id AS "userId", company_id AS "companyId",
                 organization_id AS "organizationId",
                 action, resource, resource_id AS "resourceId",
                 details, ip_address AS "ipAddress", user_agent AS "userAgent",
                 timestamp`,
      [data.userId || null, data.companyId || null, orgId, data.action, data.resource,
       data.resourceId || null, JSON.stringify(data.details || {}), data.ipAddress || null, data.userAgent || null],
      orgId,
      'AuditLogRepository.create',
      client
    );
    return rows[0];
  }
}

