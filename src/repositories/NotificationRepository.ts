import { BaseRepository } from './BaseRepository';
import { query } from '../lib/database';
import { notificationIdentitySql } from '../middlewares/notificationAccess';

export interface NotificationInput {
  userId: string;
  companyId: string | null;
  type: string;
  title: string;
  message: string;
  actionUrl?: string;
}

export class NotificationRepository extends BaseRepository {
  protected tableName = 'notifications';

  async list(organizationId: string, page: number, limit: number, userId: string) {
    const offset = (page - 1) * limit;
    let q = `
      SELECT n.*, u.name as user_name, c.name as company_name
      FROM notifications n
      LEFT JOIN users u ON n.user_id = u.id
      LEFT JOIN companies c ON n.company_id = c.id
      WHERE n.organization_id = $1 AND n.user_id = $2 AND ${notificationIdentitySql('n.organization_id','$2')}
    `;
    const params: any[] = [organizationId, userId];
    q += ` ORDER BY n.created_at DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`;
    params.push(limit, offset);
    const { rows } = await query(q, params);
    const countRes = await query(`SELECT COUNT(*)::int as total FROM notifications n WHERE n.organization_id=$1 AND n.user_id=$2 AND ${notificationIdentitySql('n.organization_id','$2')}`, [organizationId,userId]);
    return { data: rows, total: countRes.rows[0]?.total || 0 };
  }

  async getById(id: string, organizationId: string, userId: string) {
    const { rows } = await query(`
      SELECT n.*, u.name as user_name, c.name as company_name
      FROM notifications n
      LEFT JOIN users u ON n.user_id = u.id
      LEFT JOIN companies c ON n.company_id = c.id
      WHERE n.id = $1 AND n.organization_id = $2 AND n.user_id=$3 AND ${notificationIdentitySql('n.organization_id','$3')}
    `, [id, organizationId, userId]);
    return rows[0] || null;
  }

  async create(data: NotificationInput & { organizationId: string }) {
    const { rows } = await query(`
      INSERT INTO notifications (user_id, company_id, type, title, message, is_read, action_url, organization_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [data.userId, data.companyId, data.type, data.title, data.message, false, data.actionUrl||null, data.organizationId]);
    return rows[0];
  }

  async markAsRead(id: string, organizationId: string, userId: string) {
    const { rows } = await query(`
      UPDATE notifications n SET is_read = true WHERE id = $1 AND organization_id = $2 AND user_id = $3 AND ${notificationIdentitySql('n.organization_id','$3')} RETURNING id
    `, [id, organizationId, userId]);
    return rows[0] || null;
  }

  async delete(id: string, organizationId: string, userId: string) {
    const { rows } = await query(`DELETE FROM notifications n WHERE id=$1 AND organization_id=$2 AND user_id=$3 AND ${notificationIdentitySql('n.organization_id','$3')} RETURNING id`, [id, organizationId,userId]);
    return rows[0] || null;
  }
}

