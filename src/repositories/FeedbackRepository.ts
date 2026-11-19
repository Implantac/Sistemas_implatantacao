import { BaseRepository, type QueryOptions } from './BaseRepository';
import type { Feedback } from '../types';

export interface FeedbackInput {
  userId: string;
  companyId: string;
  projectId?: string | null;
  type: string;
  rating?: number;
  title: string;
  description?: string;
  category?: string;
  status?: string;
}

export class FeedbackRepository extends BaseRepository {
  constructor() {
    super('feedbacks');
  }

  async findAll(organizationId: string, opts: QueryOptions = {}): Promise<Feedback[]> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { clause } = this.buildPagination(opts);
    const orderBy = this.buildOrderBy({ orderBy: 'f.created_at', orderDirection: 'DESC', ...opts });

    const { rows } = await this.exec<Feedback>(
      `SELECT f.id,
              f.user_id AS "userId",
              f.company_id AS "companyId",
              f.project_id AS "projectId",
              f.type,
              f.rating,
              f.title,
              f.description,
              f.category,
              f.status,
              f.created_at AS "createdAt",
              f.updated_at AS "updatedAt",
              u.name AS "userName",
              p.name AS "projectName",
              c.name AS "companyName"
       FROM feedbacks f
       LEFT JOIN users u ON f.user_id = u.id
       LEFT JOIN projects p ON f.project_id = p.id
       LEFT JOIN companies c ON f.company_id = c.id
       WHERE f.organization_id = $1
       ${orderBy}
       ${clause}`,
      [orgId],
      orgId,
      'FeedbackRepository.findAll'
    );
    return rows;
  }

  async count(organizationId: string): Promise<number> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rows } = await this.exec<{ total: number }>(
      'SELECT COUNT(*)::int AS total FROM feedbacks WHERE organization_id = $1',
      [orgId],
      orgId,
      'FeedbackRepository.count'
    );
    return Number(rows[0]?.total || 0);
  }

  async findById(id: string, organizationId: string): Promise<Feedback | null> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rows } = await this.exec<Feedback>(
      `SELECT f.id,
              f.user_id AS "userId",
              f.company_id AS "companyId",
              f.project_id AS "projectId",
              f.type,
              f.rating,
              f.title,
              f.description,
              f.category,
              f.status,
              f.created_at AS "createdAt",
              f.updated_at AS "updatedAt",
              u.name AS "userName",
              p.name AS "projectName",
              c.name AS "companyName"
       FROM feedbacks f
       LEFT JOIN users u ON f.user_id = u.id
       LEFT JOIN projects p ON f.project_id = p.id
       LEFT JOIN companies c ON f.company_id = c.id
       WHERE f.id = $1 AND f.organization_id = $2`,
      [id, orgId],
      orgId,
      'FeedbackRepository.findById'
    );
    return rows[0] || null;
  }

  async create(data: FeedbackInput & { organizationId: string }): Promise<Feedback> {
    const orgId = this.normalizeOrganizationId(data.organizationId);
    const { rows } = await this.exec<Feedback>(
      `INSERT INTO feedbacks (
         user_id, company_id, project_id, type, rating, title, description, category, status, organization_id
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING id,
                 user_id AS "userId",
                 company_id AS "companyId",
                 project_id AS "projectId",
                 type,
                 rating,
                 title,
                 description,
                 category,
                 status,
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      [
        data.userId,
        data.companyId,
        data.projectId || null,
        data.type,
        data.rating || null,
        data.title,
        data.description || null,
        data.category || null,
        data.status || 'open',
        orgId,
      ],
      orgId,
      'FeedbackRepository.create'
    );
    return rows[0];
  }

  async update(id: string, organizationId: string, updates: Partial<FeedbackInput>): Promise<Feedback | null> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const allowed = ['user_id', 'company_id', 'project_id', 'type', 'rating', 'title', 'description', 'category', 'status'];
    const sets: string[] = [];
    const values: unknown[] = [];
    let p = 1;

    for (const [key, value] of Object.entries(updates)) {
      const snake = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
      if (allowed.includes(snake)) {
        sets.push(`${snake} = $${p}`);
        values.push(value);
        p++;
      }
    }

    if (sets.length === 0) return null;

    sets.push('updated_at = NOW()');
    values.push(id, orgId);
    const { rows } = await this.exec<Feedback>(
      `UPDATE feedbacks
       SET ${sets.join(', ')}
       WHERE id = $${p} AND organization_id = $${p + 1}
       RETURNING id,
                 user_id AS "userId",
                 company_id AS "companyId",
                 project_id AS "projectId",
                 type,
                 rating,
                 title,
                 description,
                 category,
                 status,
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      values,
      orgId,
      'FeedbackRepository.update'
    );
    return rows[0] || null;
  }

  async delete(id: string, organizationId: string): Promise<boolean> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rowCount } = await this.exec(
      'DELETE FROM feedbacks WHERE id = $1 AND organization_id = $2',
      [id, orgId],
      orgId,
      'FeedbackRepository.delete'
    );
    return (rowCount || 0) > 0;
  }
}

