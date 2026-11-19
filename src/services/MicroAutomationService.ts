import { query } from '../lib/database';
import { eventBus, EventType, EventPayload } from '../lib/EventBus';
import { logger } from '../config/logger';

export interface MicroAutomationLog {
  id: string;
  organizationId: string;
  automationType: 'task_chain' | 'sla_pause' | 'client_followup';
  triggerEvent: string;
  sourceId: string;
  actionTaken: string;
  resultStatus: 'success' | 'skipped' | 'failed';
  metadata?: Record<string, unknown>;
  createdAt: string;
}

class MicroAutomationService {
  private isInitialized = false;

  initialize() {
    if (this.isInitialized) return;
    this.isInitialized = true;

    // 1. Task completed → activate next dependent task
    eventBus.onEvent(EventType.TASK_COMPLETED, this.handleTaskCompleted.bind(this));
    eventBus.onEvent(EventType.TASK_STATUS_CHANGED, this.handleTaskStatusChanged.bind(this));

    // 2. Task blocked → pause SLA / create alert
    eventBus.onEvent(EventType.TASK_BLOCKED, this.handleTaskBlocked.bind(this));

    // 3. Client inactive detection (run periodically via cron or manual trigger)
    // Register handler for explicit checks
    logger.info('[MICRO-AUTO] Micro automation service initialized');
  }

  private async logAutomation(
    organizationId: string,
    automationType: MicroAutomationLog['automationType'],
    triggerEvent: string,
    sourceId: string,
    actionTaken: string,
    resultStatus: MicroAutomationLog['resultStatus'],
    metadata?: Record<string, unknown>
  ) {
    try {
      await query(
        `INSERT INTO micro_automation_logs
         (organization_id, automation_type, trigger_event, source_id, action_taken, result_status, metadata, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
        [organizationId, automationType, triggerEvent, sourceId, actionTaken, resultStatus, JSON.stringify(metadata || {})]
      );
    } catch (err) {
      logger.warn({ err }, '[MICRO-AUTO] Failed to log automation');
    }
  }

  /** 1. Task completed → activate next task in chain */
  private async handleTaskCompleted(payload: EventPayload) {
    const { id: taskId, projectId, companyId: organizationId } = payload.data;
    if (!projectId || !organizationId) return;

    try {
      // Find the completed task to get its phase and order
      const { rows: [completedTask] } = await query(
        `SELECT phase_id, task_order FROM tasks WHERE id = $1 AND organization_id = $2`,
        [taskId, organizationId]
      );
      if (!completedTask) return;

      // Find next task in same phase/project with higher task_order
      const { rows: [nextTask] } = await query(
        `SELECT id, title, status, task_order
         FROM tasks
         WHERE project_id = $1
           AND organization_id = $2
           AND status = 'pending'
           AND (
             (phase_id IS NOT DISTINCT FROM $3 AND task_order > $4)
             OR (phase_id IS NOT DISTINCT FROM $3 AND task_order = $4 AND id > $5)
           )
         ORDER BY task_order ASC, id ASC
         LIMIT 1`,
        [projectId, organizationId, completedTask.phase_id, completedTask.task_order, taskId]
      );

      if (!nextTask) {
        await this.logAutomation(
          organizationId, 'task_chain', EventType.TASK_COMPLETED,
          taskId, 'No pending next task found', 'skipped',
          { projectId, phaseId: completedTask.phase_id }
        );
        return;
      }

      // Activate next task
      await query(
        `UPDATE tasks SET status = 'in_progress', updated_at = NOW() WHERE id = $1`,
        [nextTask.id]
      );

      // Create notification for assignee
      await query(
        `INSERT INTO notifications (user_id, company_id, organization_id, type, title, message, is_read, created_at)
         SELECT assignee_id, $1, $1, 'automation', $2, $3, false, NOW()
         FROM tasks WHERE id = $4 AND assignee_id IS NOT NULL`,
        [organizationId, 'Próxima tarefa ativada', `A tarefa "${nextTask.title}" foi automaticamente ativada.`, nextTask.id]
      );

      await this.logAutomation(
        organizationId, 'task_chain', EventType.TASK_COMPLETED,
        taskId, `Activated next task ${nextTask.id}`, 'success',
        { nextTaskId: nextTask.id, nextTaskTitle: nextTask.title, projectId }
      );

      logger.info({ taskId, nextTaskId: nextTask.id }, '[MICRO-AUTO] Task chain activated');
    } catch (err) {
      logger.error({ err, taskId }, '[MICRO-AUTO] Task chain automation failed');
      await this.logAutomation(
        organizationId, 'task_chain', EventType.TASK_COMPLETED,
        taskId, 'Automation error', 'failed', { error: (err as Error).message }
      );
    }
  }

  /** Listen for status changes to detect blocked tasks */
  private async handleTaskStatusChanged(payload: EventPayload) {
    if (payload.data.newStatus === 'blocked') {
      await this.handleTaskBlocked(payload);
    }
  }

  /** 2. Task blocked → pause SLA / create alert */
  private async handleTaskBlocked(payload: EventPayload) {
    const { id: taskId, projectId, companyId: organizationId } = payload.data;
    if (!organizationId) return;

    try {
      const { rows: [task] } = await query(
        `SELECT title, assignee_id, due_date FROM tasks WHERE id = $1 AND organization_id = $2`,
        [taskId, organizationId]
      );
      if (!task) return;

      // Create alert notification for project manager / assignee
      await query(
        `INSERT INTO notifications (user_id, company_id, organization_id, type, title, message, is_read, created_at)
         SELECT assignee_id, $1, $1, 'automation', $2, $3, false, NOW()
         FROM tasks WHERE id = $4 AND assignee_id IS NOT NULL`,
        [organizationId, 'Tarefa bloqueada - SLA pausado', `A tarefa "${task.title}" foi bloqueada. O acompanhamento de SLA foi pausado até a desbloqueio.`, taskId]
      );

      // Also notify project manager
      await query(
        `INSERT INTO notifications (user_id, company_id, organization_id, type, title, message, is_read, created_at)
         SELECT consultant_responsible_id, $1, $1, 'automation', $2, $3, false, NOW()
         FROM projects WHERE id = $4 AND consultant_responsible_id IS NOT NULL`,
        [organizationId, 'Tarefa bloqueada no projeto', `A tarefa "${task.title}" foi bloqueada. Ação pode ser necessária.`, projectId]
      );

      await this.logAutomation(
        organizationId, 'sla_pause', EventType.TASK_BLOCKED,
        taskId, 'SLA pause alert created', 'success',
        { projectId, taskTitle: task.title, dueDate: task.due_date }
      );

      logger.info({ taskId }, '[MICRO-AUTO] SLA pause alert created for blocked task');
    } catch (err) {
      logger.error({ err, taskId }, '[MICRO-AUTO] SLA pause automation failed');
      await this.logAutomation(
        organizationId, 'sla_pause', EventType.TASK_BLOCKED,
        taskId, 'Automation error', 'failed', { error: (err as Error).message }
      );
    }
  }

  /** 3. Detect inactive clients and create follow-up tasks */
  async checkInactiveClients(organizationId: string, inactiveDaysThreshold = 14): Promise<{ checked: number; followUpsCreated: number }> {
    try {
      // Find projects with no recent task updates, visits, or communications
      const { rows: inactiveProjects } = await query(
        `SELECT p.id AS project_id, p.name AS project_name, p.company_id,
                c.name AS company_name, p.consultant_responsible_id
         FROM projects p
         JOIN companies c ON p.company_id = c.id
         WHERE p.organization_id = $1
           AND p.status IN ('in_progress', 'planning')
           AND (
             p.updated_at < NOW() - INTERVAL '${inactiveDaysThreshold} days'
             OR NOT EXISTS (
               SELECT 1 FROM tasks t
               WHERE t.project_id = p.id AND t.updated_at > NOW() - INTERVAL '${inactiveDaysThreshold} days'
             )
           )
           AND NOT EXISTS (
             SELECT 1 FROM visits v
             WHERE v.project_id = p.id AND v.scheduled_date > NOW() - INTERVAL '${inactiveDaysThreshold} days'
           )
         LIMIT 50`,
        [organizationId]
      );

      let followUpsCreated = 0;
      for (const project of inactiveProjects) {
        // Check if follow-up already exists for this project in last 7 days
        const { rows: [existing] } = await query(
          `SELECT 1 FROM tasks
           WHERE project_id = $1
             AND title LIKE '%Follow-up%'
             AND created_at > NOW() - INTERVAL '7 days'
           LIMIT 1`,
          [project.project_id]
        );
        if (existing) continue;

        // Create follow-up task
        await query(
          `INSERT INTO tasks (title, description, status, priority, project_id, assignee_id, due_date, tags, organization_id, created_at, updated_at)
           VALUES ($1, $2, 'pending', 'high', $3, $4, NOW() + INTERVAL '3 days', $5, $6, NOW(), NOW())`,
          [
            `Follow-up: ${project.company_name}`,
            `Cliente inativo por ${inactiveDaysThreshold} dias. Projeto: ${project.project_name}. Entrar em contato para reativar o processo de implantação.`,
            project.project_id,
            project.consultant_responsible_id,
            JSON.stringify(['automation', 'follow-up', 'client-inactive']),
            organizationId
          ]
        );
        followUpsCreated++;

        await this.logAutomation(
          organizationId, 'client_followup', 'periodic_check',
          project.project_id, `Follow-up task created for ${project.company_name}`, 'success',
          { companyName: project.company_name, projectName: project.project_name, consultantId: project.consultant_responsible_id }
        );
      }

      logger.info({ checked: inactiveProjects.length, followUpsCreated }, '[MICRO-AUTO] Inactive client check completed');
      return { checked: inactiveProjects.length, followUpsCreated };
    } catch (err) {
      logger.error({ err, organizationId }, '[MICRO-AUTO] Inactive client check failed');
      return { checked: 0, followUpsCreated: 0 };
    }
  }

  /** Get recent automation logs for an organization */
  async getLogs(organizationId: string, limit = 50): Promise<MicroAutomationLog[]> {
    const { rows } = await query(
      `SELECT id, organization_id AS "organizationId", automation_type AS "automationType",
              trigger_event AS "triggerEvent", source_id AS "sourceId",
              action_taken AS "actionTaken", result_status AS "resultStatus",
              metadata, created_at AS "createdAt"
       FROM micro_automation_logs
       WHERE organization_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [organizationId, limit]
    );
    return rows.map((r: any) => ({
      ...r,
      metadata: typeof r.metadata === 'string' ? JSON.parse(r.metadata) : r.metadata,
    }));
  }
}

export const microAutomationService = new MicroAutomationService();

