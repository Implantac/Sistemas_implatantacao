import { BaseRepository } from './BaseRepository';
import { query, transaction } from '../lib/database';

export interface MessageInput {
  content: string;
  senderId: string;
  type?: string;
  projectId?: string | null;
  companyId: string;
  attachments?: any[];
  recipients?: string[];
  mentions?: string[];
  parentId?: string | null;
}

export class MessageRepository extends BaseRepository {
  protected tableName = 'messages';

  async list(organizationId: string, page: number, limit: number, projectId?: string, companyId?: string) {
    const offset = (page - 1) * limit;
    let q = `
      SELECT m.*, u.name as sender_name, p.name as project_name, c.name as company_name,
        COALESCE((SELECT json_agg(json_build_object('id',ru.id,'name',ru.name,'email',ru.email,'role',ru.role,'company_id',ru.company_id))
          FROM message_recipients mr JOIN users ru ON mr.user_id=ru.id WHERE mr.message_id=m.id), '[]'::json) as recipients,
        COALESCE((SELECT json_agg(json_build_object('id',mu.id,'name',mu.name,'email',mu.email,'role',mu.role,'company_id',mu.company_id))
          FROM message_mentions mm JOIN users mu ON mm.user_id=mu.id WHERE mm.message_id=m.id), '[]'::json) as mentions
      FROM messages m
      LEFT JOIN users u ON m.sender_id = u.id
      LEFT JOIN projects p ON m.project_id = p.id
      LEFT JOIN companies c ON m.company_id = c.id
      WHERE m.organization_id = $1
    `;
    const params: any[] = [organizationId];
    if (projectId) { q += ` AND m.project_id = $${params.length+1}`; params.push(projectId); }
    if (companyId) { q += ` AND m.company_id = $${params.length+1}`; params.push(companyId); }
    q += ` ORDER BY m.timestamp DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`;
    params.push(limit, offset);
    const { rows } = await query(q, params);
    const countRes = await query(`SELECT COUNT(*)::int as total FROM messages WHERE organization_id = $1`, [organizationId]);
    return { data: rows, total: countRes.rows[0]?.total || 0 };
  }

  async getById(id: string, organizationId: string) {
    const { rows } = await query(`
      SELECT m.*, u.name as sender_name, p.name as project_name, c.name as company_name,
        COALESCE((SELECT json_agg(json_build_object('id',ru.id,'name',ru.name,'email',ru.email,'role',ru.role,'company_id',ru.company_id))
          FROM message_recipients mr JOIN users ru ON mr.user_id=ru.id WHERE mr.message_id=m.id), '[]'::json) as recipients,
        COALESCE((SELECT json_agg(json_build_object('id',mu.id,'name',mu.name,'email',mu.email,'role',mu.role,'company_id',mu.company_id))
          FROM message_mentions mm JOIN users mu ON mm.user_id=mu.id WHERE mm.message_id=m.id), '[]'::json) as mentions
      FROM messages m
      LEFT JOIN users u ON m.sender_id = u.id
      LEFT JOIN projects p ON m.project_id = p.id
      LEFT JOIN companies c ON m.company_id = c.id
      WHERE m.id = $1 AND m.organization_id = $2
    `, [id, organizationId]);
    return rows[0] || null;
  }

  async create(data: MessageInput & { organizationId: string }) {
    return transaction(async (client) => {
      const ins = await client.query(`
        INSERT INTO messages (content, sender_id, type, project_id, company_id, attachments, is_read, parent_id, organization_id)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *
      `, [data.content, data.senderId, data.type||'text', data.projectId||null, data.companyId,
          JSON.stringify(data.attachments||[]), false, data.parentId||null, data.organizationId]);
      const msg = ins.rows[0];
      const recipients = (data.recipients||[]).filter((r): r is string => typeof r === 'string');
      const mentions = (data.mentions||[]).filter((m): m is string => typeof m === 'string');
      if (recipients.length) {
        const ph = recipients.map((_,i) => `($1,$${i+2})`).join(',');
        await client.query(`INSERT INTO message_recipients (message_id,user_id) VALUES ${ph} ON CONFLICT DO NOTHING`, [msg.id, ...recipients]);
      }
      if (mentions.length) {
        const ph = mentions.map((_,i) => `($1,$${i+2})`).join(',');
        await client.query(`INSERT INTO message_mentions (message_id,user_id) VALUES ${ph} ON CONFLICT DO NOTHING`, [msg.id, ...mentions]);
      }
      return msg;
    });
  }

  async delete(id: string, organizationId: string) {
    const { rows } = await query('DELETE FROM messages WHERE id=$1 AND organization_id=$2 RETURNING id', [id, organizationId]);
    return rows[0] || null;
  }
}

