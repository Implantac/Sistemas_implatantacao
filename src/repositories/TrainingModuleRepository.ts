import type { PoolClient } from 'pg';
import { BaseRepository } from './BaseRepository';
import { query } from '../lib/database';

export interface TrainingModuleInput {
  title: string;
  module?: string;
  description?: string;
  type?: string;
  content?: string;
  duration?: number;
  companyId: string;
  projectId?: string | null;
  isRequired?: boolean;
  order?: number;
  responsibleUserId?: string | null;
  participants?: any[];
  startDate?: string;
  startTime?: string;
}

export class TrainingModuleRepository extends BaseRepository {
  protected tableName = 'training_modules';

  async list(organizationId: string, page: number, limit: number, companyId?: string, projectId?: string, scopedUserId: string | null = null) {
    const offset = (page - 1) * limit;
    let q = `
      SELECT tm.*, c.name as company_name, p.name as project_name
      FROM training_modules tm
      LEFT JOIN companies c ON tm.company_id = c.id AND c.organization_id=tm.organization_id
      LEFT JOIN projects p ON tm.project_id = p.id AND p.organization_id=tm.organization_id
      WHERE tm.organization_id = $1
    `;
    const params: any[] = [organizationId, scopedUserId];
    q += ` AND (tm.project_id IS NULL OR EXISTS(SELECT 1 FROM projects pp WHERE pp.id=tm.project_id AND pp.organization_id=tm.organization_id AND ($2::uuid IS NULL OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.organization_id=pp.organization_id AND pm.project_id=pp.id AND pm.user_id=$2))))`;
    if (companyId) { q += ` AND tm.company_id = $${params.length+1}`; params.push(companyId); }
    if (projectId) { q += ` AND tm.project_id = $${params.length+1}`; params.push(projectId); }
    const countQuery = q.replace(/SELECT tm\.\*, c\.name as company_name, p\.name as project_name/, "SELECT COUNT(*)::int as total");
    const countRes = await query(countQuery, params);
    q += ` ORDER BY tm."order" ASC, tm.created_at DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`;
    params.push(limit, offset);
    const { rows } = await query(q, params);
    return { data: rows, total: countRes.rows[0]?.total || 0 };
  }

  async getById(id: string, organizationId: string, scopedUserId: string | null = null) {
    const { rows } = await query(`
      SELECT tm.*, c.name as company_name, p.name as project_name
      FROM training_modules tm
      LEFT JOIN companies c ON tm.company_id = c.id AND c.organization_id=tm.organization_id
      LEFT JOIN projects p ON tm.project_id = p.id AND p.organization_id=tm.organization_id
      WHERE tm.id = $1 AND tm.organization_id = $2
        AND (tm.project_id IS NULL OR EXISTS(SELECT 1 FROM projects pp WHERE pp.id=tm.project_id AND pp.organization_id=tm.organization_id AND ($3::uuid IS NULL OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.organization_id=pp.organization_id AND pm.project_id=pp.id AND pm.user_id=$3))))
    `, [id, organizationId, scopedUserId]);
    return rows[0] || null;
  }

  async create(data: TrainingModuleInput & { organizationId: string }, scopedUserId: string | null = null, db?: PoolClient) {
    const { rows } = await (db ? db.query.bind(db) : query)(`
      INSERT INTO training_modules (title, module, description, type, content, duration, company_id, project_id,
        is_required, "order", responsible_user_id, participants, start_date, start_time, organization_id)
      SELECT $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14,$15
      WHERE EXISTS(SELECT 1 FROM companies c WHERE c.id=$7 AND c.organization_id=$15) AND
       ($8::uuid IS NULL OR EXISTS(SELECT 1 FROM projects p WHERE p.id=$8 AND p.organization_id=$15 AND ($16::uuid IS NULL OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.organization_id=p.organization_id AND pm.project_id=p.id AND pm.user_id=$16))))
      RETURNING *
    `, [
      data.title, data.module||'Comercial', data.description||'', data.type||'', data.content||'',
      data.duration||0, data.companyId, data.projectId||null, data.isRequired||false, data.order||0,
      data.responsibleUserId||null, JSON.stringify(data.participants||[]), data.startDate||null,
      data.startTime||null, data.organizationId, scopedUserId
    ]);
    return rows[0];
  }

  async update(id: string, organizationId: string, updates: Partial<TrainingModuleInput>, scopedUserId: string | null = null, db?: PoolClient) {
    const fields: Record<string, string> = {
      title:'title', module:'module', description:'description', type:'type', content:'content',
      duration:'duration', companyId:'company_id', projectId:'project_id', isRequired:'is_required',
      order:'"order"', responsibleUserId:'responsible_user_id', participants:'participants',
      startDate:'start_date', startTime:'start_time'
    };
    const sets: string[] = [];
    const values: any[] = [];
    let p = 1;
    const indexes: Record<string, number> = {};
    for (const [key, value] of Object.entries(updates)) {
      const col = fields[key];
      if (col) {
        indexes[key] = p;
        sets.push(`${col} = $${p}`);
        values.push(key === 'participants' ? JSON.stringify(value||[]) : value);
        p++;
      }
    }
    if (sets.length === 0) return null;
    sets.push('updated_at = NOW()');
    values.push(id, organizationId, scopedUserId);
    const destination = indexes.projectId ? ` AND ($${indexes.projectId}::uuid IS NULL OR EXISTS(SELECT 1 FROM projects dp WHERE dp.id=$${indexes.projectId} AND dp.organization_id=tm.organization_id AND ($${p+2}::uuid IS NULL OR EXISTS(SELECT 1 FROM project_memberships dpm WHERE dpm.organization_id=dp.organization_id AND dpm.project_id=dp.id AND dpm.user_id=$${p+2}))))` : '';
    const company = indexes.companyId ? ` AND EXISTS(SELECT 1 FROM companies dc WHERE dc.id=$${indexes.companyId} AND dc.organization_id=tm.organization_id)` : '';
    const { rows } = await (db ? db.query.bind(db) : query)(`UPDATE training_modules tm SET ${sets.join(', ')} WHERE tm.id = $${p} AND tm.organization_id = $${p+1}
      AND (tm.project_id IS NULL OR EXISTS(SELECT 1 FROM projects pp WHERE pp.id=tm.project_id AND pp.organization_id=tm.organization_id AND ($${p+2}::uuid IS NULL OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.organization_id=pp.organization_id AND pm.project_id=pp.id AND pm.user_id=$${p+2})))) ${destination} ${company} RETURNING *`, values);
    return rows[0] || null;
  }

  async delete(id: string, organizationId: string, scopedUserId: string | null = null, db?: PoolClient) {
    const { rows } = await (db ? db.query.bind(db) : query)(`DELETE FROM training_modules tm WHERE tm.id=$1 AND tm.organization_id=$2 AND (tm.project_id IS NULL OR EXISTS(SELECT 1 FROM projects pp WHERE pp.id=tm.project_id AND pp.organization_id=tm.organization_id AND ($3::uuid IS NULL OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.organization_id=pp.organization_id AND pm.project_id=pp.id AND pm.user_id=$3)))) RETURNING tm.id, tm.company_id, tm.project_id`, [id, organizationId, scopedUserId]);
    return rows[0] || null;
  }
}

