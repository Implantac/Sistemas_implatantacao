import { BaseRepository } from './BaseRepository';
import { query } from '../lib/database';
import type { PoolClient } from 'pg';
import type { VisitAttachment } from '../types';

export interface VisitInput {
  title: string;
  description?: string;
  companyId: string;
  projectId?: string | null;
  clientName?: string;
  clientContact?: string;
  address?: string;
  scheduledDate: string;
  status?: string;
  duration?: number;
  priority?: string;
  assignedTo?: string | null;
  notes?: string;
  checklist?: any[];
  attachments?: any[];
  location?: any;
}

export interface VisitCommentInput {
  content: string;
  mentions?: string[];
  attachments?: VisitAttachment[];
  parentId?: string | null;
}

export class VisitRepository extends BaseRepository {
  protected tableName = 'visits';
  protected columns = [
    'id', 'title', 'description', 'company_id', 'project_id', 'client_name',
    'client_contact', 'address', 'scheduled_date', 'duration', 'status',
    'priority', 'assigned_to', 'created_by', 'notes', 'checklist',
    'attachments', 'location', 'reminder_sent', 'completed_at',
    'cancelled_at', 'cancellation_reason', 'created_at', 'updated_at'
  ];

  async list(organizationId: string, page: number, limit: number, status?: string) {
    const offset = (page - 1) * limit;
    let q = `
      SELECT v.*,
        json_build_object('id', u.id, 'name', u.name, 'email', u.email, 'role', u.role) as assigned_to,
        json_build_object('id', c.id, 'name', c.name, 'email', c.email, 'role', c.role) as created_by
      FROM visits v
      LEFT JOIN users u ON v.assigned_to = u.id
      LEFT JOIN users c ON v.created_by = c.id
      WHERE v.organization_id = $1
    `;
    const params: any[] = [organizationId];
    if (status) {
      q += ` AND v.status = $2`;
      params.push(status);
    }
    q += ` ORDER BY v.scheduled_date DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const { rows } = await query(q, params);
    const countRes = await query(
      `SELECT COUNT(*)::int as total FROM visits WHERE organization_id = $1 ${status ? 'AND status = $2' : ''}`,
      status ? [organizationId, status] : [organizationId]
    );
    return { data: rows, total: countRes.rows[0]?.total || 0 };
  }

  async getById(id: string, organizationId: string) {
    const { rows } = await query(`
      SELECT v.*,
        json_build_object('id', u.id, 'name', u.name, 'email', u.email, 'role', u.role) as assigned_to,
        json_build_object('id', c.id, 'name', c.name, 'email', c.email, 'role', c.role) as created_by
      FROM visits v
      LEFT JOIN users u ON v.assigned_to = u.id
      LEFT JOIN users c ON v.created_by = c.id
      WHERE v.id = $1 AND v.organization_id = $2
    `, [id, organizationId]);
    return rows[0] || null;
  }

  async create(data: VisitInput & { createdBy: string; organizationId: string }, client?: PoolClient) {
    const { rows } = await (client ? client.query.bind(client) : query)(`
      INSERT INTO visits (title, description, company_id, project_id, client_name, client_contact,
        address, scheduled_date, duration, status, priority, assigned_to, created_by,
        notes, checklist, attachments, location, organization_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
      RETURNING *
    `, [
      data.title, data.description || null, data.companyId, data.projectId || null,
      data.clientName || null, data.clientContact || null, data.address || null,
      data.scheduledDate, data.duration || 60, 'scheduled', data.priority || 'medium',
      data.assignedTo || null, data.createdBy, data.notes || null,
      JSON.stringify(data.checklist || []), JSON.stringify(data.attachments || []),
      JSON.stringify(data.location || {}), data.organizationId
    ]);
    return rows[0];
  }

  async update(id: string, organizationId: string, updates: Partial<VisitInput>, client?: PoolClient) {
    const allowed = [
      'title','description','client_name','client_contact','address',
      'scheduled_date','duration','status','priority','assigned_to',
      'notes','checklist','attachments','location','completed_at',
      'cancelled_at','cancellation_reason'
    ];
    const sets: string[] = [];
    const values: any[] = [];
    let p = 1;
    for (const [key, value] of Object.entries(updates)) {
      const snake = key.replace(/[A-Z]/g, l => `_${l.toLowerCase()}`);
      if (allowed.includes(snake)) {
        sets.push(`${snake} = $${p}`);
        values.push(typeof value === 'object' && value !== null ? JSON.stringify(value) : value);
        p++;
      }
    }
    if (sets.length === 0) return null;
    sets.push('updated_at = NOW()');
    values.push(id, organizationId);
    const { rows } = await (client ? client.query.bind(client) : query)(`
      UPDATE visits SET ${sets.join(', ')} WHERE id = $${p} AND organization_id = $${p+1} RETURNING *
    `, values);
    return rows[0] || null;
  }

  async delete(id: string, organizationId: string) {
    const { rows } = await query(
      'DELETE FROM visits WHERE id = $1 AND organization_id = $2 RETURNING id',
      [id, organizationId]
    );
    return rows[0] || null;
  }

  async listComments(visitId: string, organizationId: string) {
    const { rows } = await query(`
      SELECT
        vc.id,
        vc.visit_id AS "visitId",
        vc.user_id AS "userId",
        json_build_object(
          'id', u.id,
          'name', u.name,
          'email', u.email,
          'role', u.role,
          'avatar', u.avatar,
          'companyId', u.company_id
        ) AS "user",
        vc.content,
        COALESCE(vc.mentions, '[]'::jsonb) AS mentions,
        COALESCE(vc.attachments, '[]'::jsonb) AS attachments,
        vc.parent_id AS "parentId",
        vc.is_edited AS "isEdited",
        vc.edited_at AS "editedAt",
        vc.created_at AS "createdAt",
        vc.updated_at AS "updatedAt"
      FROM visit_comments vc
      JOIN visits v ON v.id = vc.visit_id
      JOIN users u ON u.id = vc.user_id
      WHERE vc.visit_id = $1 AND v.organization_id = $2
      ORDER BY vc.created_at ASC
    `, [visitId, organizationId]);

    const byId = new Map<string, any>();
    const roots: any[] = [];
    for (const row of rows) {
      byId.set(row.id, { ...row, replies: [] });
    }
    for (const row of byId.values()) {
      if (row.parentId && byId.has(row.parentId)) {
        byId.get(row.parentId).replies.push(row);
      } else {
        roots.push(row);
      }
    }
    return roots;
  }

  async createComment(visitId: string, organizationId: string, userId: string, data: VisitCommentInput, client?: PoolClient) {
    const { rows } = await (client ? client.query.bind(client) : query)(`
      WITH inserted AS (
        INSERT INTO visit_comments (visit_id, user_id, content, mentions, attachments, parent_id)
        SELECT $1, $3, $4, $5::jsonb, $6::jsonb, $7::uuid
        FROM visits v
        WHERE v.id = $1
          AND v.organization_id = $2
          AND (
            $7::uuid IS NULL OR EXISTS (
              SELECT 1 FROM visit_comments parent
              WHERE parent.id = $7::uuid AND parent.visit_id = $1
            )
          )
        RETURNING *
      )
      SELECT
        i.id,
        i.visit_id AS "visitId",
        i.user_id AS "userId",
        json_build_object(
          'id', u.id,
          'name', u.name,
          'email', u.email,
          'role', u.role,
          'avatar', u.avatar,
          'companyId', u.company_id
        ) AS "user",
        i.content,
        i.mentions,
        i.attachments,
        i.parent_id AS "parentId",
        i.is_edited AS "isEdited",
        i.edited_at AS "editedAt",
        i.created_at AS "createdAt",
        i.updated_at AS "updatedAt",
        '[]'::jsonb AS replies
      FROM inserted i
      JOIN users u ON u.id = i.user_id
    `, [
      visitId,
      organizationId,
      userId,
      data.content,
      JSON.stringify(data.mentions || []),
      JSON.stringify(data.attachments || []),
      data.parentId || null,
    ]);
    return rows[0] || null;
  }

  async updateComment(visitId: string, commentId: string, organizationId: string, userId: string, content: string, client?: PoolClient) {
    const { rows } = await (client ? client.query.bind(client) : query)(`
      WITH updated AS (
        UPDATE visit_comments vc
        SET content = $5, is_edited = true, edited_at = NOW(), updated_at = NOW()
        FROM visits v
        WHERE vc.id = $1
          AND vc.visit_id = $2
          AND vc.user_id = $4
          AND v.id = vc.visit_id
          AND v.organization_id = $3
        RETURNING vc.*
      )
      SELECT
        uvc.id,
        uvc.visit_id AS "visitId",
        uvc.user_id AS "userId",
        json_build_object(
          'id', u.id,
          'name', u.name,
          'email', u.email,
          'role', u.role,
          'avatar', u.avatar,
          'companyId', u.company_id
        ) AS "user",
        uvc.content,
        uvc.mentions,
        uvc.attachments,
        uvc.parent_id AS "parentId",
        uvc.is_edited AS "isEdited",
        uvc.edited_at AS "editedAt",
        uvc.created_at AS "createdAt",
        uvc.updated_at AS "updatedAt",
        '[]'::jsonb AS replies
      FROM updated uvc
      JOIN users u ON u.id = uvc.user_id
    `, [commentId, visitId, organizationId, userId, content]);
    return rows[0] || null;
  }

  async deleteComment(visitId: string, commentId: string, organizationId: string, userId: string, client?: PoolClient) {
    const { rows } = await (client ? client.query.bind(client) : query)(`
      DELETE FROM visit_comments vc
      USING visits v
      WHERE vc.id = $1
        AND vc.visit_id = $2
        AND vc.user_id = $4
        AND v.id = vc.visit_id
        AND v.organization_id = $3
      RETURNING vc.id
    `, [commentId, visitId, organizationId, userId]);
    return rows[0] || null;
  }

  async listHistory(visitId: string, organizationId: string, action?: string, limit = 50) {
    const params: any[] = [visitId, organizationId, Math.min(limit, 100)];
    const actionFilter = action ? 'AND vh.action = $4' : '';
    if (action) {
      params.push(action);
    }

    const { rows } = await query(`
      SELECT
        vh.id,
        vh.visit_id AS "visitId",
        vh.user_id AS "userId",
        json_build_object('id', u.id, 'name', u.name, 'email', u.email, 'role', u.role, 'avatar', u.avatar) AS "user",
        vh.action,
        vh.field_name AS "fieldName",
        vh.old_value AS "oldValue",
        vh.new_value AS "newValue",
        vh.description,
        vh.ip_address AS "ipAddress",
        vh.user_agent AS "userAgent",
        vh.created_at AS "createdAt"
      FROM visit_history vh
      JOIN visits v ON v.id = vh.visit_id
      LEFT JOIN users u ON u.id = vh.user_id
      WHERE vh.visit_id = $1 AND v.organization_id = $2
      ${actionFilter}
      ORDER BY vh.created_at DESC
      LIMIT $3
    `, params);
    return rows;
  }

  async addHistory(data: {
    visitId: string;
    organizationId: string;
    userId?: string | null;
    action: string;
    fieldName?: string | null;
    oldValue?: unknown;
    newValue?: unknown;
    description: string;
    ipAddress?: string | null;
    userAgent?: string | null;
  }, client?: PoolClient) {
    await (client ? client.query.bind(client) : query)(`
      INSERT INTO visit_history (
        visit_id, user_id, action, field_name, old_value, new_value, description, ip_address, user_agent
      )
      SELECT $1, $3, $4, $5, $6, $7, $8, $9, $10
      FROM visits v
      WHERE v.id = $1 AND v.organization_id = $2
    `, [
      data.visitId,
      data.organizationId,
      data.userId || null,
      data.action,
      data.fieldName || null,
      data.oldValue === undefined ? null : JSON.stringify(data.oldValue),
      data.newValue === undefined ? null : JSON.stringify(data.newValue),
      data.description,
      data.ipAddress || null,
      data.userAgent || null,
    ]);
  }
}

