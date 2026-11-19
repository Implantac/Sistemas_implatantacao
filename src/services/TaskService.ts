import { TaskRepository } from '../repositories/TaskRepository';
import { AuditLogRepository } from '../repositories/AuditLogRepository';
import { transaction } from '../lib/database';
import type { PoolClient } from 'pg';
import type { Task } from '../types';
import type { RequestAuditContext } from '../utils/requestAuditContext';
import { assertTaskAssignee } from './taskAssignee';

export class TaskService {
  private repo = new TaskRepository();
  private auditRepo = new AuditLogRepository();

  async list(organizationId: string, page = 1, limit = 50, projectId?: string, scopedUserId: string | null = null) {
    const [data,total]=await Promise.all([
      this.repo.findAll(organizationId,{page,limit},projectId,scopedUserId),
      this.repo.count(organizationId,projectId,scopedUserId),
    ]);
    return {data,total,page,limit,totalPages:Math.ceil(total/limit)||1};
  }
  async getById(id:string, organizationId:string):Promise<Task|null> { return this.repo.findById(id,organizationId); }

  private async checkUsers(db:PoolClient, organizationId:string, data:Partial<Task>) {
    const ids=[...new Set([data.assigneeId,data.reporterId].filter((id):id is string=>Boolean(id)))];
    if (!ids.length) return;
    const valid=await db.query(`SELECT m.user_id FROM organization_memberships m JOIN users u ON u.id=m.user_id
      WHERE m.organization_id=$1 AND m.user_id=ANY($2::uuid[]) AND u.is_active IS NOT FALSE
      AND u.role <> 'client_director' AND m.role <> 'cliente' FOR SHARE OF m,u`,[organizationId,ids]);
    if (valid.rowCount !== ids.length) throw Object.assign(new Error('Responsavel ou solicitante nao e membro interno ativo da organizacao.'),{status:409,code:'TASK_USER_CONFLICT'});
  }
  private async checkAssigneeAccess(db:PoolClient, taskId:string, organizationId:string) {
    const result=await db.query('SELECT project_id,assignee_id FROM tasks WHERE id=$1 AND organization_id=$2',[taskId,organizationId]);
    const item=result.rows[0]; if (item) await assertTaskAssignee(db,organizationId,item.project_id,item.assignee_id);
  }
  private async projectCompany(db:PoolClient,projectId:string,organizationId:string):Promise<string> {
    const result=await db.query('SELECT company_id FROM projects WHERE id=$1 AND organization_id=$2',[projectId,organizationId]);
    if (!result.rows[0]) throw Object.assign(new Error('Projeto nao pertence a organizacao.'),{status:409,code:'TASK_PROJECT_CONFLICT'});
    return result.rows[0].company_id;
  }
  async create(data:Omit<Task,'id'|'createdAt'|'updatedAt'>, organizationId:string, actorUserId?:string, context:RequestAuditContext={}):Promise<Task> {
    return transaction(async db=>{
      await this.checkUsers(db,organizationId,data);
      const companyId=await this.projectCompany(db,data.projectId,organizationId);
      const task=await this.repo.create(data,organizationId,db);
      if (data.assigneeId) await this.checkAssigneeAccess(db,task.id,organizationId);
      await this.auditRepo.create({userId:actorUserId||null,companyId,organizationId,action:'create_task',resource:'tasks',resourceId:task.id,
        details:{title:task.title,projectId:task.projectId},ipAddress:context.ipAddress||null,userAgent:context.userAgent||null},organizationId,db);
      return task;
    });
  }
  async update(id:string,data:Partial<Task>,organizationId:string,actorUserId?:string,context:RequestAuditContext={}):Promise<Task|null> {
    return transaction(async db=>{
      await this.checkUsers(db,organizationId,data);
      const task=await this.repo.update(id,data,organizationId,db);
      if (!task) return null;
      if (data.assigneeId || data.projectId) await this.checkAssigneeAccess(db,task.id,organizationId);
      const companyId=await this.projectCompany(db,task.projectId,organizationId);
      await this.auditRepo.create({userId:actorUserId||null,companyId,organizationId,action:'update_task',resource:'tasks',resourceId:id,
        details:data,ipAddress:context.ipAddress||null,userAgent:context.userAgent||null},organizationId,db);
      return task;
    });
  }
  async delete(id:string,organizationId:string,actorUserId?:string,context:RequestAuditContext={}):Promise<boolean> {
    return transaction(async db=>{
      const current=await db.query('SELECT project_id FROM tasks WHERE id=$1 AND organization_id=$2 FOR UPDATE',[id,organizationId]);
      if (!current.rows[0]) return false;
      const companyId=await this.projectCompany(db,current.rows[0].project_id,organizationId);
      const deleted=await this.repo.delete(id,organizationId,db);
      if (deleted) await this.auditRepo.create({userId:actorUserId||null,companyId,organizationId,action:'delete_task',resource:'tasks',resourceId:id,
        details:{},ipAddress:context.ipAddress||null,userAgent:context.userAgent||null},organizationId,db);
      return deleted;
    });
  }
}
