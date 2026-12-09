import { query } from '../lib/database';
import { eventBus, EventType, EventPayload } from '../lib/EventBus';
import { AutomationRule } from '../types';

export class AutomationEngine {
  private rulesCache: AutomationRule[] = [];

  constructor() {
    this.refreshRules();
    eventBus.onEvent('*' as any, this.handleEvent.bind(this));
  }

  private async refreshRules() {
    try {
      const { rows } = await query(
        'SELECT id, company_id, name, event_type, conditions, actions, is_active, created_at, updated_at FROM automation_rules WHERE is_active = true'
      );
      this.rulesCache = rows;
    } catch (error) {
      console.warn('[AUTO] Rules table not ready:', (error as Error).message);
      this.rulesCache = [];
    }
  }

  private handleEvent(payload: EventPayload) {
    this.rulesCache
      .filter(rule => rule.event_type === payload.type)
      .forEach(async (rule) => {
        if (this.matchConditions(rule.conditions, payload.data)) {
          await this.executeActions(rule.actions, payload.data, rule.company_id);
        }
      });
  }

  private matchConditions(conditions: Record<string, any>, data: any): boolean {
    return Object.entries(conditions).every(([key, expected]) => {
      const actual = data[key];
      if (Array.isArray(expected)) {
        return expected.includes(actual);
      }
      return actual === expected;
    });
  }

  private async createAutomationNotification(companyId: string, title: string, message: string, userId?: string) {
    await query(`
      INSERT INTO notifications (user_id, company_id, organization_id, type, title, message, is_read, action_url)
      VALUES ($1, $2, $2, $3, $4, $5, $6, $7)
    `, [userId || null, companyId, 'automation', title, message, false, null]);
  }

  private async createAutomationTask(companyId: string, taskData: any) {
    await query(`
      INSERT INTO tasks (title, description, status, priority, project_id, assignee_id, due_date, tags, organization_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `, [
      taskData.title,
      taskData.description || '',
      taskData.status || 'pending',
      taskData.priority || 'medium',
      taskData.projectId || null,
      taskData.assigneeId || null,
      taskData.dueDate || null,
      JSON.stringify(taskData.tags || []),
      companyId
    ]);
  }

  private async executeActions(actions: Record<string, any>, data: any, companyId: string) {
    try {
      if (actions.notify) {
        await this.createAutomationNotification(
          companyId,
          actions.notify.title?.replace(/{{event}}/g, data.type || '') || 'Acao Automatica',
          actions.notify.message?.replace(/{{taskId}}/g, data.id || '').replace(/{{companyId}}/g, companyId) || 'Evento disparado',
          actions.notify.userId
        );
      }

      if (actions.createTask) {
        await this.createAutomationTask(companyId, {
          title: actions.createTask.title?.replace(/{{event}}/g, data.type || '') || 'Tarefa Automatica',
          description: actions.createTask.description || `Criada automaticamente do evento ${data.type}`,
          status: actions.createTask.status || 'pending',
          priority: actions.createTask.priority || 'medium',
          projectId: actions.createTask.projectId || data.projectId,
          assigneeId: actions.createTask.assigneeId,
          dueDate: actions.createTask.dueDate,
          tags: actions.createTask.tags || ['automation']
        });
        console.log('[AUTO] Task criada para company:', companyId);
      }

      if (actions.createRisk) {
        console.log('[AUTO] Risk criada stub:', actions.createRisk);
      }

      console.log('[AUTO-ENGINE] Executed successfully:', actions);
    } catch (error) {
      console.error('[AUTO-ENGINE] Execution error:', error);
    }
  }

  async toggleRule(ruleId: string, isActive: boolean) {
    await query('UPDATE automation_rules SET is_active = $1 WHERE id = $2', [isActive, ruleId]);
    await this.refreshRules();
  }
}

export const automationEngine = new AutomationEngine();

