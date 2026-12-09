import type { PoolClient } from 'pg';
import { BaseRepository, type QueryOptions } from './BaseRepository';
import type { Task } from '../types';

export class TaskRepository extends BaseRepository {
  constructor() {
    super('tasks');
  }

  async findAll(organizationId: string, opts: QueryOptions = {}, projectId?: string, scopedUserId: string | null = null): Promise<Task[]> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { clause } = this.buildPagination(opts);
    const orderBy = this.buildOrderBy({ orderBy: 't.created_at', orderDirection: 'DESC', ...opts });
    const projectFilter = 'AND ($2::uuid IS NULL OR t.project_id=$2) AND ($3::uuid IS NULL OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.organization_id=t.organization_id AND pm.project_id=t.project_id AND pm.user_id=$3))';
    const params = [orgId,projectId || null,scopedUserId];

    const { rows } = await this.exec<Task>(
      `SELECT t.id, t.title, t.description, t.status, t.priority,
              t.assignee_id AS "assigneeId", t.reporter_id AS "reporterId",
              t.due_date AS "dueDate", t.project_id AS "projectId", t.phase_id AS "phaseId",
              t.progress, t.tags,
              t.estimated_hours AS "estimatedHours", t.actual_hours AS "actualHours",
              t.created_at AS "createdAt", t.updated_at AS "updatedAt",
              p.name AS "projectName",
              u1.name AS "assigneeName", u2.name AS "reporterName"
       FROM tasks t
       LEFT JOIN projects p ON t.project_id = p.id
       LEFT JOIN users u1 ON t.assignee_id = u1.id
       LEFT JOIN users u2 ON t.reporter_id = u2.id
       WHERE t.organization_id = $1 ${projectFilter}
       ${orderBy}
       ${clause}`,
      params,
      orgId,
      'TaskRepository.findAll'
    );
    return rows;
  }

  async count(organizationId: string, projectId?: string, scopedUserId: string | null = null): Promise<number> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const projectFilter = 'AND ($2::uuid IS NULL OR t.project_id=$2) AND ($3::uuid IS NULL OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.organization_id=t.organization_id AND pm.project_id=t.project_id AND pm.user_id=$3))';
    const params = [orgId,projectId || null,scopedUserId];
    const { rows } = await this.exec<{ count: number }>(
      `SELECT COUNT(*)::int AS count FROM tasks t WHERE t.organization_id = $1 ${projectFilter}`,
      params,
      orgId,
      'TaskRepository.count'
    );
    return Number(rows[0]?.count || 0);
  }

  async findById(id: string, organizationId: string): Promise<Task | null> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rows } = await this.exec<Task>(
      `SELECT t.id, t.title, t.description, t.status, t.priority,
              t.assignee_id AS "assigneeId", t.reporter_id AS "reporterId",
              t.due_date AS "dueDate", t.project_id AS "projectId", t.phase_id AS "phaseId",
              t.progress, t.tags,
              t.estimated_hours AS "estimatedHours", t.actual_hours AS "actualHours",
              t.created_at AS "createdAt", t.updated_at AS "updatedAt",
              p.name AS "projectName",
              u1.name AS "assigneeName", u2.name AS "reporterName"
       FROM tasks t
       LEFT JOIN projects p ON t.project_id = p.id
       LEFT JOIN users u1 ON t.assignee_id = u1.id
       LEFT JOIN users u2 ON t.reporter_id = u2.id
       WHERE t.id = $1 AND t.organization_id = $2
       LIMIT 1`,
      [id, orgId],
      orgId,
      'TaskRepository.findById'
    );
    return rows[0] || null;
  }

  async create(data: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>, organizationId: string, client?: PoolClient): Promise<Task> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rows } = await this.exec<Task>(
      `INSERT INTO tasks (title, description, status, priority, assignee_id, reporter_id,
                         due_date, project_id, phase_id, progress, tags,
                         estimated_hours, actual_hours, organization_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING id, title, description, status, priority,
                 assignee_id AS "assigneeId", reporter_id AS "reporterId",
                 (SELECT name FROM users WHERE users.id = tasks.assignee_id) AS "assigneeName",
                 (SELECT name FROM users WHERE users.id = tasks.reporter_id) AS "reporterName",
                 due_date AS "dueDate", project_id AS "projectId", phase_id AS "phaseId",
                 progress, tags,
                 estimated_hours AS "estimatedHours", actual_hours AS "actualHours",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [data.title, data.description || '', data.status || 'pending', data.priority || 'medium',
       data.assigneeId || data.assignee?.id || null, data.reporterId || data.reporter?.id || null, data.dueDate || null,
       data.projectId || null, data.phaseId || null, data.progress || 0,
       JSON.stringify(data.tags || []), data.estimatedHours || 0, data.actualHours || 0, orgId],
      orgId,
      'TaskRepository.create',
      client
    );
    return rows[0];
  }

  async update(id: string, data: Partial<Task>, organizationId: string, client?: PoolClient): Promise<Task | null> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.title !== undefined) { fields.push(`title = $${idx++}`); values.push(data.title); }
    if (data.description !== undefined) { fields.push(`description = $${idx++}`); values.push(data.description); }
    if (data.status !== undefined) { fields.push(`status = $${idx++}`); values.push(data.status); }
    if (data.priority !== undefined) { fields.push(`priority = $${idx++}`); values.push(data.priority); }
    if (data.assigneeId !== undefined || data.assignee?.id !== undefined) { fields.push(`assignee_id = $${idx++}`); values.push(data.assigneeId ?? data.assignee?.id); }
    if (data.reporterId !== undefined || data.reporter?.id !== undefined) { fields.push(`reporter_id = $${idx++}`); values.push(data.reporterId ?? data.reporter?.id); }
    if (data.dueDate !== undefined) { fields.push(`due_date = $${idx++}`); values.push(data.dueDate); }
    if (data.projectId !== undefined) { fields.push(`project_id = $${idx++}`); values.push(data.projectId); }
    if (data.phaseId !== undefined) { fields.push(`phase_id = $${idx++}`); values.push(data.phaseId); }
    if (data.progress !== undefined) { fields.push(`progress = $${idx++}`); values.push(data.progress); }
    if (data.tags !== undefined) { fields.push(`tags = $${idx++}`); values.push(JSON.stringify(data.tags)); }
    if (data.estimatedHours !== undefined) { fields.push(`estimated_hours = $${idx++}`); values.push(data.estimatedHours); }
    if (data.actualHours !== undefined) { fields.push(`actual_hours = $${idx++}`); values.push(data.actualHours); }

    if (fields.length === 0) return this.findById(id, orgId);

    values.push(id, orgId);
    const { rows } = await this.exec<Task>(
      `UPDATE tasks
       SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${idx++} AND organization_id = $${idx}
       RETURNING id, title, description, status, priority,
                 assignee_id AS "assigneeId", reporter_id AS "reporterId",
                 (SELECT name FROM users WHERE users.id = tasks.assignee_id) AS "assigneeName",
                 (SELECT name FROM users WHERE users.id = tasks.reporter_id) AS "reporterName",
                 due_date AS "dueDate", project_id AS "projectId", phase_id AS "phaseId",
                 progress, tags,
                 estimated_hours AS "estimatedHours", actual_hours AS "actualHours",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      values,
      orgId,
      'TaskRepository.update',
      client
    );
    return rows[0] || null;
  }

  async delete(id: string, organizationId: string, client?: PoolClient): Promise<boolean> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rowCount } = await this.exec(
      'DELETE FROM tasks WHERE id = $1 AND organization_id = $2',
      [id, orgId],
      orgId,
      'TaskRepository.delete',
      client
    );
    return (rowCount || 0) > 0;
  }
}

