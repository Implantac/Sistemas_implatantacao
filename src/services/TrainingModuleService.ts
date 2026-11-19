import type { PoolClient } from 'pg';
import { TrainingModuleRepository, type TrainingModuleInput } from '../repositories/TrainingModuleRepository';
import { AuditLogRepository } from '../repositories/AuditLogRepository';
import { transaction } from '../lib/database';
import { assertTaskAssignee } from './taskAssignee';
import type { RequestAuditContext } from '../utils/requestAuditContext';

export class TrainingModuleService {
  private repo = new TrainingModuleRepository();
  private audit = new AuditLogRepository();

  async list(organizationId: string, page: number, limit: number, companyId?: string, projectId?: string, scopedUserId: string | null = null) {
    return this.repo.list(organizationId, page, limit, companyId, projectId, scopedUserId);
  }
  async getById(id: string, organizationId: string, scopedUserId: string | null = null) {
    return this.repo.getById(id, organizationId, scopedUserId);
  }
  private async validateResponsible(db: PoolClient, organizationId: string, projectId: string | null, responsibleId: string | null) {
    if (!responsibleId) return;
    if (projectId) {
      try { await assertTaskAssignee(db, organizationId, projectId, responsibleId); }
      catch (error: any) {
        if (error?.code === 'TASK_ASSIGNEE_CONFLICT') throw Object.assign(new Error('Responsavel deve ser membro ativo com acesso ao projeto.'), {status:409,code:'TRAINING_RESPONSIBLE_CONFLICT'});
        throw error;
      }
      return;
    }
    const found = await db.query(`SELECT u.id FROM users u JOIN organization_memberships m ON m.user_id=u.id AND m.organization_id=$2
      WHERE u.id=$1 AND u.is_active IS NOT FALSE AND u.role <> 'client_director' AND m.role IN ('admin','gestor','consultor','desenvolvimento') FOR SHARE OF u,m`, [responsibleId,organizationId]);
    if (!found.rows[0]) throw Object.assign(new Error('Responsavel deve ser membro interno ativo da organizacao.'), {status:409,code:'TRAINING_RESPONSIBLE_CONFLICT'});
  }
  private async record(db: PoolClient, action: string, item: any, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}, changedFields: string[] = []) {
    await this.audit.create({ userId:actorUserId || null, companyId:item.company_id, organizationId, action, resource:'training_modules', resourceId:item.id,
      details:{projectId:item.project_id, changedFields}, ipAddress:context.ipAddress || null, userAgent:context.userAgent || null }, organizationId, db);
  }
  async create(data: TrainingModuleInput, organizationId: string, scopedUserId: string | null = null, actorUserId?: string, context: RequestAuditContext = {}) {
    return transaction(async db => {
      const item=await this.repo.create({...data,organizationId},scopedUserId,db);
      if (!item) return null;
      await this.validateResponsible(db,organizationId,item.project_id,item.responsible_user_id);
      await this.record(db,'create_training_module',item,organizationId,actorUserId,context);
      return item;
    });
  }
  async update(id: string, data: Partial<TrainingModuleInput>, organizationId: string, scopedUserId: string | null = null, actorUserId?: string, context: RequestAuditContext = {}) {
    return transaction(async db => {
      const item=await this.repo.update(id,organizationId,data,scopedUserId,db);
      if (!item) return null;
      if (Object.prototype.hasOwnProperty.call(data,'responsibleUserId') || Object.prototype.hasOwnProperty.call(data,'projectId')) await this.validateResponsible(db,organizationId,item.project_id,item.responsible_user_id);
      await this.record(db,'update_training_module',item,organizationId,actorUserId,context,Object.keys(data));
      return item;
    });
  }
  async delete(id: string, organizationId: string, scopedUserId: string | null = null, actorUserId?: string, context: RequestAuditContext = {}) {
    return transaction(async db => {
      const item=await this.repo.delete(id,organizationId,scopedUserId,db);
      if (!item) return null;
      await this.record(db,'delete_training_module',item,organizationId,actorUserId,context);
      return item;
    });
  }
}
