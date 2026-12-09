import type { PoolClient } from 'pg';
import { BaseRepository, type QueryOptions } from './BaseRepository';
import type { Project } from '../types';

export class ProjectRepository extends BaseRepository {
  constructor() {
    super('projects');
  }

  async findAll(organizationId: string, opts: QueryOptions = {}, scopedUserId: string | null = null): Promise<Project[]> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { clause } = this.buildPagination(opts);
    const orderBy = this.buildOrderBy({ orderBy: 'p.created_at', orderDirection: 'DESC', ...opts });

    const { rows } = await this.exec<Project>(
      `SELECT p.id, p.name, p.description,
              p.company_id AS "companyId", p.organization_id AS "organizationId",
              p.client_id AS "clientId", p.system_name AS "systemName",
              p.forecast_date AS "forecastDate", p.consultant_responsible_id AS "consultantResponsibleId",
              p.methodology_id AS "methodologyId", p.template_id AS "templateId",
              p.status, p.progress,
              p.start_date AS "startDate", p.end_date AS "endDate",
              p.budget, p.spent,
              p.manager_id AS "managerId", p.phases,
              p.created_at AS "createdAt", p.updated_at AS "updatedAt",
              c.name AS "companyName",
              u.name AS "managerName",
              cu.name AS "consultantName"
       FROM projects p
       LEFT JOIN companies c ON p.company_id = c.id
       LEFT JOIN users u ON p.manager_id = u.id
       LEFT JOIN users cu ON p.consultant_responsible_id = cu.id
       WHERE p.organization_id = $1
       AND ($2::uuid IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=p.organization_id AND pm.project_id=p.id AND pm.user_id=$2))
       ${orderBy}
       ${clause}`,
      [orgId, scopedUserId],
      orgId,
      'ProjectRepository.findAll'
    );
    return rows;
  }

  async findById(id: string, organizationId: string): Promise<Project | null> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rows } = await this.exec<Project>(
      `SELECT p.id, p.name, p.description,
              p.company_id AS "companyId", p.organization_id AS "organizationId",
              p.client_id AS "clientId", p.system_name AS "systemName",
              p.forecast_date AS "forecastDate", p.consultant_responsible_id AS "consultantResponsibleId",
              p.methodology_id AS "methodologyId", p.template_id AS "templateId",
              p.status, p.progress,
              p.start_date AS "startDate", p.end_date AS "endDate",
              p.budget, p.spent,
              p.manager_id AS "managerId", p.phases,
              p.created_at AS "createdAt", p.updated_at AS "updatedAt",
              c.name AS "companyName",
              u.name AS "managerName",
              cu.name AS "consultantName"
       FROM projects p
       LEFT JOIN companies c ON p.company_id = c.id
       LEFT JOIN users u ON p.manager_id = u.id
       LEFT JOIN users cu ON p.consultant_responsible_id = cu.id
       WHERE p.id = $1 AND p.organization_id = $2
       LIMIT 1`,
      [id, orgId],
      orgId,
      'ProjectRepository.findById'
    );
    return rows[0] || null;
  }

  async create(data: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>, organizationId: string, client?: PoolClient): Promise<Project> {
    const orgId = this.normalizeOrganizationId(organizationId, data.organizationId);
    const { rows } = await this.exec<Project>(
      `INSERT INTO projects (name, description, company_id, organization_id, client_id, system_name,
                            status, progress, start_date, end_date, forecast_date, budget, spent,
                            manager_id, consultant_responsible_id, methodology_id, template_id, phases)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
       RETURNING id, name, description,
                 company_id AS "companyId", organization_id AS "organizationId",
                 client_id AS "clientId", system_name AS "systemName",
                 forecast_date AS "forecastDate", consultant_responsible_id AS "consultantResponsibleId",
                 methodology_id AS "methodologyId", template_id AS "templateId",
                 status, progress,
                 start_date AS "startDate", end_date AS "endDate",
                 budget, spent,
                 manager_id AS "managerId", phases,
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [data.name, data.description || '', data.companyId, orgId, data.clientId || data.companyId,
       data.systemName || null, data.status || 'planning', data.progress || 0,
       data.startDate || null, data.endDate || null, data.forecastDate || data.endDate || null,
       data.budget || 0, data.spent || 0, data.managerId || data.manager?.id || null,
       data.consultantResponsibleId || null, data.methodologyId || null, data.templateId || null,
       JSON.stringify(data.phases || [])],
      orgId,
      'ProjectRepository.create',
      client
    );
    return rows[0];
  }

  async update(id: string, data: Partial<Project>, organizationId: string, client?: PoolClient): Promise<Project | null> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.name !== undefined) { fields.push(`name = $${idx++}`); values.push(data.name); }
    if (data.description !== undefined) { fields.push(`description = $${idx++}`); values.push(data.description); }
    if (data.companyId !== undefined) { fields.push(`company_id = $${idx++}`); values.push(data.companyId); }
    if (data.clientId !== undefined) { fields.push(`client_id = $${idx++}`); values.push(data.clientId); }
    if (data.systemName !== undefined) { fields.push(`system_name = $${idx++}`); values.push(data.systemName); }
    if (data.status !== undefined) { fields.push(`status = $${idx++}`); values.push(data.status); }
    if (data.progress !== undefined) { fields.push(`progress = $${idx++}`); values.push(data.progress); }
    if (data.startDate !== undefined) { fields.push(`start_date = $${idx++}`); values.push(data.startDate); }
    if (data.endDate !== undefined) { fields.push(`end_date = $${idx++}`); values.push(data.endDate); }
    if (data.forecastDate !== undefined) { fields.push(`forecast_date = $${idx++}`); values.push(data.forecastDate); }
    if (data.budget !== undefined) { fields.push(`budget = $${idx++}`); values.push(data.budget); }
    if (data.spent !== undefined) { fields.push(`spent = $${idx++}`); values.push(data.spent); }
    if (data.managerId !== undefined || data.manager?.id !== undefined) { fields.push(`manager_id = $${idx++}`); values.push(data.managerId ?? data.manager?.id); }
    if (data.consultantResponsibleId !== undefined) { fields.push(`consultant_responsible_id = $${idx++}`); values.push(data.consultantResponsibleId); }
    if (data.methodologyId !== undefined) { fields.push(`methodology_id = $${idx++}`); values.push(data.methodologyId); }
    if (data.templateId !== undefined) { fields.push(`template_id = $${idx++}`); values.push(data.templateId); }
    if (data.phases !== undefined) { fields.push(`phases = $${idx++}`); values.push(JSON.stringify(data.phases)); }

    if (fields.length === 0) return this.findById(id, orgId);

    values.push(id, orgId);
    const { rows } = await this.exec<Project>(
      `UPDATE projects
       SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${idx++} AND organization_id = $${idx}
       RETURNING id, name, description,
                 company_id AS "companyId", organization_id AS "organizationId",
                 client_id AS "clientId", system_name AS "systemName",
                 forecast_date AS "forecastDate", consultant_responsible_id AS "consultantResponsibleId",
                 methodology_id AS "methodologyId", template_id AS "templateId",
                 status, progress,
                 start_date AS "startDate", end_date AS "endDate",
                 budget, spent,
                 manager_id AS "managerId", phases,
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      values,
      orgId,
      'ProjectRepository.update',
      client
    );
    return rows[0] || null;
  }

  async delete(id: string, organizationId: string, client?: PoolClient): Promise<boolean> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rowCount } = await this.exec(
      'DELETE FROM projects WHERE id = $1 AND organization_id = $2',
      [id, orgId],
      orgId,
      'ProjectRepository.delete',
      client
    );
    return (rowCount || 0) > 0;
  }

  async count(organizationId: string, scopedUserId: string | null = null): Promise<number> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rows } = await this.exec<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM projects p WHERE organization_id = $1 AND ($2::uuid IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=p.organization_id AND pm.project_id=p.id AND pm.user_id=$2))',
      [orgId, scopedUserId],
      orgId
    );
    return parseInt(rows[0]?.count || '0', 10);
  }
}

