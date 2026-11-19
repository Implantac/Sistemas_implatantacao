import { BaseRepository, type QueryOptions } from './BaseRepository';
import type { Risk } from '../types';

export class RiskRepository extends BaseRepository {
  constructor() {
    super('risks');
  }

  async findAll(organizationId: string, opts: QueryOptions = {}, filters?: { projectId?: string; companyId?: string }): Promise<Risk[]> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { clause } = this.buildPagination(opts);
    const orderBy = this.buildOrderBy({ orderBy: 'r.created_at', orderDirection: 'DESC', ...opts });

    const conditions: string[] = ['r.organization_id = $1'];
    const params: unknown[] = [orgId];
    let idx = 2;

    if (filters?.projectId) { conditions.push(`r.project_id = $${idx++}`); params.push(filters.projectId); }
    if (filters?.companyId) { conditions.push(`r.company_id = $${idx++}`); params.push(filters.companyId); }

    const { rows } = await this.exec<Risk>(
      `SELECT r.id, r.title, r.description, r.level, r.status,
              r.probability, r.impact, r.risk_score AS "riskScore", r.mitigation,
              r.action_plan AS "actionPlan", r.owner_id AS "ownerId",
              r.project_id AS "projectId", r.company_id AS "companyId",
              r.created_at AS "createdAt", r.updated_at AS "updatedAt",
              p.name AS "projectName", c.name AS "companyName", u.name AS "ownerName"
       FROM risks r
       LEFT JOIN projects p ON r.project_id = p.id
       LEFT JOIN companies c ON r.company_id = c.id
       LEFT JOIN users u ON r.owner_id = u.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY r.created_at DESC
       ${clause}`,
      params,
      orgId,
      'RiskRepository.findAll'
    );
    return rows;
  }

  async count(organizationId: string, filters?: { projectId?: string; companyId?: string }): Promise<number> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const conditions: string[] = ['organization_id = $1'];
    const params: unknown[] = [orgId];
    let idx = 2;

    if (filters?.projectId) { conditions.push(`project_id = $${idx++}`); params.push(filters.projectId); }
    if (filters?.companyId) { conditions.push(`company_id = $${idx++}`); params.push(filters.companyId); }

    const { rows } = await this.exec<{ count: number }>(
      `SELECT COUNT(*)::int AS count FROM risks WHERE ${conditions.join(' AND ')}`,
      params,
      orgId,
      'RiskRepository.count'
    );
    return Number(rows[0]?.count || 0);
  }

  async findById(id: string, organizationId: string): Promise<Risk | null> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rows } = await this.exec<Risk>(
      `SELECT r.id, r.title, r.description, r.level, r.status,
              r.probability, r.impact, r.risk_score AS "riskScore", r.mitigation,
              r.action_plan AS "actionPlan", r.owner_id AS "ownerId",
              r.project_id AS "projectId", r.company_id AS "companyId",
              r.created_at AS "createdAt", r.updated_at AS "updatedAt",
              p.name AS "projectName", c.name AS "companyName", u.name AS "ownerName"
       FROM risks r
       LEFT JOIN projects p ON r.project_id = p.id
       LEFT JOIN companies c ON r.company_id = c.id
       LEFT JOIN users u ON r.owner_id = u.id
       WHERE r.id = $1 AND r.organization_id = $2
       LIMIT 1`,
      [id, orgId],
      orgId,
      'RiskRepository.findById'
    );
    return rows[0] || null;
  }

  async create(data: Omit<Risk, 'id' | 'createdAt' | 'updatedAt'>, organizationId: string): Promise<Risk> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rows } = await this.exec<Risk>(
      `INSERT INTO risks (title, description, level, status, probability, impact, risk_score,
                         mitigation, action_plan, owner_id, project_id, company_id, organization_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING id, title, description, level, status,
                 probability, impact, risk_score AS "riskScore", mitigation,
                 action_plan AS "actionPlan", owner_id AS "ownerId",
                 project_id AS "projectId", company_id AS "companyId",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [data.title, data.description || '', data.level, data.status || 'identified',
       data.probability || 0, data.impact || 0, data.riskScore || 0, data.mitigation || '',
       JSON.stringify(data.actionPlan || []), data.owner?.id || null, data.projectId || null,
       data.companyId || null, orgId],
      orgId,
      'RiskRepository.create'
    );
    return rows[0];
  }

  async update(id: string, data: Partial<Risk>, organizationId: string): Promise<Risk | null> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.title !== undefined) { fields.push(`title = $${idx++}`); values.push(data.title); }
    if (data.description !== undefined) { fields.push(`description = $${idx++}`); values.push(data.description); }
    if (data.level !== undefined) { fields.push(`level = $${idx++}`); values.push(data.level); }
    if (data.status !== undefined) { fields.push(`status = $${idx++}`); values.push(data.status); }
    if (data.probability !== undefined) { fields.push(`probability = $${idx++}`); values.push(data.probability); }
    if (data.impact !== undefined) { fields.push(`impact = $${idx++}`); values.push(data.impact); }
    if (data.riskScore !== undefined) { fields.push(`risk_score = $${idx++}`); values.push(data.riskScore); }
    if (data.mitigation !== undefined) { fields.push(`mitigation = $${idx++}`); values.push(data.mitigation); }
    if (data.actionPlan !== undefined) { fields.push(`action_plan = $${idx++}`); values.push(JSON.stringify(data.actionPlan)); }
    if (data.owner?.id !== undefined) { fields.push(`owner_id = $${idx++}`); values.push(data.owner.id); }
    if (data.projectId !== undefined) { fields.push(`project_id = $${idx++}`); values.push(data.projectId); }
    if (data.companyId !== undefined) { fields.push(`company_id = $${idx++}`); values.push(data.companyId); }

    if (fields.length === 0) return this.findById(id, orgId);

    values.push(id, orgId);
    const { rows } = await this.exec<Risk>(
      `UPDATE risks
       SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${idx++} AND organization_id = $${idx}
       RETURNING id, title, description, level, status,
                 probability, impact, risk_score AS "riskScore", mitigation,
                 action_plan AS "actionPlan", owner_id AS "ownerId",
                 project_id AS "projectId", company_id AS "companyId",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      values,
      orgId,
      'RiskRepository.update'
    );
    return rows[0] || null;
  }

  async delete(id: string, organizationId: string): Promise<boolean> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rowCount } = await this.exec(
      'DELETE FROM risks WHERE id = $1 AND organization_id = $2',
      [id, orgId],
      orgId,
      'RiskRepository.delete'
    );
    return (rowCount || 0) > 0;
  }
}

