import { NotificationRepository, type NotificationInput } from '../repositories/NotificationRepository';
import { query } from '../lib/database';

export class NotificationService {
  private repo = new NotificationRepository();

  async list(organizationId: string, page: number, limit: number, userId?: string) {
    return this.repo.list(organizationId, page, limit, userId);
  }

  async getById(id: string, organizationId: string) {
    return this.repo.getById(id, organizationId);
  }

  async create(data: NotificationInput, organizationId: string) {
    return this.repo.create({ ...data, organizationId });
  }

  async markAsRead(id: string, organizationId: string, userId: string) {
    return this.repo.markAsRead(id, organizationId, userId);
  }

  async delete(id: string, organizationId: string) {
    return this.repo.delete(id, organizationId);
  }
}

// LEGACY API COMPATIBILITY (used by scheduler.ts, visitNotifications.ts, tests)
async function addNotification(payload: { userId: string; visitId?: string; type: string; title: string; message: string; data?: any }) {
  const organizationId = payload.data?.organizationId;
  if (!organizationId) {
    throw new Error('organizationId e obrigatorio para criar notificacoes');
  }

  const repo = new NotificationRepository();
  return repo.create({
    userId: payload.userId,
    companyId: payload.data?.companyId || null,
    type: payload.type,
    title: payload.title,
    message: payload.message,
    organizationId,
  });
}

async function getNotificationsForUser(userId: string, organizationId?: string) {
  let q = `SELECT id, user_id, company_id, organization_id, type, title, message, is_read, action_url, created_at FROM notifications WHERE user_id = $1`;
  const params: any[] = [userId];
  if (organizationId) {
    q += ` AND organization_id = $2`;
    params.push(organizationId);
  }
  q += ` ORDER BY created_at DESC`;
  const { rows } = await query(q, params);
  return rows;
}

async function getUnreadCountForUser(userId: string, organizationId?: string) {
  const organizationFilter = organizationId ? 'AND organization_id = $2' : '';
  const params = organizationId ? [userId, organizationId] : [userId];
  const { rows } = await query(
    `SELECT COUNT(*)::int AS cnt
     FROM notifications
     WHERE user_id = $1
       AND is_read = false
       ${organizationFilter}`,
    params
  );
  return rows[0]?.cnt || 0;
}

async function markAsRead(id: string, organizationId?: string, userId?: string) {
  const conditions = ['id = $1'];
  const params: string[] = [id];
  if (organizationId) {
    params.push(organizationId);
    conditions.push(`organization_id = $${params.length}`);
  }
  if (userId) {
    params.push(userId);
    conditions.push(`user_id = $${params.length}`);
  }
  await query(`UPDATE notifications SET is_read = true WHERE ${conditions.join(' AND ')}`, params);
}

async function markAllAsRead(userId: string, organizationId?: string) {
  const organizationFilter = organizationId ? 'AND organization_id = $2' : '';
  const params = organizationId ? [userId, organizationId] : [userId];
  await query(`UPDATE notifications SET is_read = true WHERE user_id = $1 ${organizationFilter}`, params);
}

async function removeNotification(id: string, organizationId?: string, userId?: string) {
  const conditions = ['id = $1'];
  const params: string[] = [id];
  if (organizationId) {
    params.push(organizationId);
    conditions.push(`organization_id = $${params.length}`);
  }
  if (userId) {
    params.push(userId);
    conditions.push(`user_id = $${params.length}`);
  }
  await query(`DELETE FROM notifications WHERE ${conditions.join(' AND ')}`, params);
}

async function checkAndSendReminders() {
  // Implementação simples e segura: varre visitas agendadas com reminder_sent=false e tenta marcar como sent quando estiver no intervalo de minutos configurado.

  // Observação: a versão completa pode evoluir para regras avançadas (cron/histórico por canal).

  // Nesta base, o schema/rota de scheduler é legado. Para manter multi-tenant consistente,
  // usamos a organizationId da visita quando disponível.
  const { rows: visits } = await query(
    `SELECT id, organization_id AS "organizationId", assigned_to AS "assignedTo",
            scheduled_date AS "scheduledDate", reminder_sent AS "reminderSent",
            reminder_times AS "reminderTimes", notify_assignee AS "notifyAssignee",
            client_name AS "clientName", title
     FROM visits
     WHERE reminder_sent = false
     ORDER BY scheduled_date ASC`
  );

  let sent = 0;

  for (const v of visits) {
    const reminderTimes: number[] = Array.isArray(v.reminderTimes) ? v.reminderTimes : [];
    const notifyAssignee: boolean = Boolean(v.notifyAssignee);

    if (!reminderTimes.length) {
      // Sem configuração de lembretes: não envia.
      continue;
    }

    const scheduled = v.scheduledDate ? new Date(v.scheduledDate).getTime() : null;
    if (!scheduled) continue;

    const now = Date.now();
    // Se agora estiver dentro de uma janela de execução (±5 min) para qualquer reminderTime
    const windowMs = 5 * 60 * 1000;

    const shouldSend = reminderTimes.some((minutesBefore) => {
      const target = scheduled - Number(minutesBefore) * 60 * 1000;
      return Math.abs(target - now) <= windowMs;
    });

    if (!shouldSend) continue;

    // Notificação: usa o repo legacy via addNotification
    // - tipo default 'reminder'
    // - message com dados mínimos
    if (notifyAssignee && v.assignedTo) {
      await addNotification({
        userId: String(v.assignedTo),
        visitId: String(v.id),
        type: 'reminder',
        title: `Lembrete de visita: ${v.title || 'Visita'}`,
        message: `A visita com ${v.clientName || 'cliente'} está próxima.` ,
        data: { organizationId: String(v.organizationId), companyId: null },
      });
      sent += 1;
    }

    // Marca como enviado independentemente de notificar (evita reenvio)
    await query(`UPDATE visits SET reminder_sent = true WHERE id = $1`, [v.id]);
  }

  return { sent };
}


export const notificationService = {
  addNotification,
  getNotificationsForUser,
  getUnreadCountForUser,
  markAsRead,
  markAllAsRead,
  removeNotification,
  checkAndSendReminders,
};

export default notificationService;

