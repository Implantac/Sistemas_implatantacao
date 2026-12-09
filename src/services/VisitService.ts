import { VisitRepository, type VisitCommentInput, type VisitInput } from '../repositories/VisitRepository';
import { AuditLogRepository } from '../repositories/AuditLogRepository';
import type { RequestAuditContext } from '../utils/requestAuditContext';
import { deleteVisitSafely } from './deleteVisit';
import { transaction } from '../lib/database';

export class VisitService {
  private repo = new VisitRepository();
  private audit = new AuditLogRepository();

  async list(organizationId: string, page: number, limit: number, status?: string) {
    return this.repo.list(organizationId, page, limit, status);
  }

  async getById(id: string, organizationId: string) {
    return this.repo.getById(id, organizationId);
  }

  async create(data: VisitInput, organizationId: string, userId: string, context: RequestAuditContext = {}) {
    return transaction(async db => {
      // Lock identities and memberships in a consistent order, then validate current roles.
      const ids = [...new Set([userId, ...(data.assignedTo ? [data.assignedTo] : [])])].sort();
      const identities = await db.query('SELECT id,role,is_active FROM users WHERE id=ANY($1::uuid[]) ORDER BY id FOR SHARE',[ids]);
      const actors = new Map(identities.rows.map(row=>[row.id,row]));
      const actor = actors.get(userId);
      if (!actor || !actor.is_active || actor.role==='client_director') throw Object.assign(new Error('Sem permissão para criar visita.'),{status:403,code:'VISIT_FORBIDDEN'});
      const memberships = await db.query('SELECT user_id,role FROM organization_memberships WHERE organization_id=$1 AND user_id=ANY($2::uuid[]) ORDER BY user_id FOR SHARE',[organizationId,ids]);
      const roles = new Map(memberships.rows.map(row=>[row.user_id,row.role]));
      if (actor.role!=='admin_saas' && !['admin','gestor'].includes(roles.get(userId))) throw Object.assign(new Error('Sem permissão para criar visita.'),{status:403,code:'VISIT_FORBIDDEN'});
      const company = await db.query('SELECT id FROM companies WHERE id=$1 AND organization_id=$2 FOR SHARE',[data.companyId,organizationId]);
      if (!company.rows[0]) throw Object.assign(new Error('Empresa não encontrada na organização.'),{status:404,code:'VISIT_COMPANY_NOT_FOUND'});
      if (data.projectId) {
        const project=await db.query('SELECT id FROM projects WHERE id=$1 AND organization_id=$2 AND (company_id=$3 OR client_id=$3) FOR SHARE',[data.projectId,organizationId,data.companyId]);
        if (!project.rows[0]) throw Object.assign(new Error('Projeto não encontrado para esta empresa e organização.'),{status:404,code:'VISIT_PROJECT_NOT_FOUND'});
      }
      if (data.assignedTo) {
        const assignee=actors.get(data.assignedTo), role=roles.get(data.assignedTo);
        if (!assignee || !assignee.is_active || assignee.role==='client_director' || !['admin','gestor','consultor','desenvolvimento'].includes(role)) throw Object.assign(new Error('Responsável não elegível para a visita.'),{status:400,code:'VISIT_ASSIGNEE_INVALID'});
        if (['consultor','desenvolvimento'].includes(role)) {
          const assignment=data.projectId ? await db.query('SELECT 1 FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3 FOR SHARE',[organizationId,data.projectId,data.assignedTo]) : {rows:[]};
          if (!assignment.rows[0]) throw Object.assign(new Error('Responsável não elegível para a visita.'),{status:400,code:'VISIT_ASSIGNEE_INVALID'});
        }
      }
      const created = await this.repo.create({ ...data, createdBy:userId, organizationId },db);
      await this.audit.create({
        userId,companyId:data.companyId,organizationId,ipAddress:context.ipAddress||null,userAgent:context.userAgent||null,
        action:'visit.create',resource:'visit',resourceId:created.id,details:{title:data.title}
      },organizationId,db);
      await this.repo.addHistory({
        visitId:created.id,organizationId,userId,action:'created',description:'Visita criada',newValue:created,
        ipAddress:context.ipAddress,userAgent:context.userAgent
      },db);
      return created;
    });
  }

  async update(id: string, data: Partial<VisitInput>, organizationId: string, userId: string, context: RequestAuditContext = {}) {
    return transaction(async db => {
      const ids=[...new Set([userId,...(data.assignedTo ? [data.assignedTo] : [])])].sort();
      const identities=await db.query('SELECT id,role,is_active FROM users WHERE id=ANY($1::uuid[]) ORDER BY id FOR SHARE',[ids]);
      const actors=new Map(identities.rows.map(row=>[row.id,row]));
      const actor=actors.get(userId);
      if (!actor || !actor.is_active || actor.role==='client_director') throw Object.assign(new Error('Sem permissão para editar visita.'),{status:403,code:'VISIT_FORBIDDEN'});
      const memberships=await db.query('SELECT user_id,role FROM organization_memberships WHERE organization_id=$1 AND user_id=ANY($2::uuid[]) ORDER BY user_id FOR SHARE',[organizationId,ids]);
      const roles=new Map(memberships.rows.map(row=>[row.user_id,row.role]));
      if (actor.role!=='admin_saas' && !['admin','gestor'].includes(roles.get(userId))) throw Object.assign(new Error('Sem permissão para editar visita.'),{status:403,code:'VISIT_FORBIDDEN'});
      const before=(await db.query('SELECT * FROM visits WHERE id=$1 AND organization_id=$2 FOR UPDATE',[id,organizationId])).rows[0];
      if (!before) return null;
      if ((data.companyId && data.companyId!==before.company_id) || (data.projectId && data.projectId!==before.project_id)) throw Object.assign(new Error('Mudança de empresa ou projeto ainda não é suportada.'),{status:409,code:'VISIT_REASSIGNMENT_UNAVAILABLE'});
      const company=await db.query('SELECT id FROM companies WHERE id=$1 AND organization_id=$2 FOR SHARE',[before.company_id,organizationId]);
      if (!company.rows[0]) throw Object.assign(new Error('Empresa não encontrada na organização.'),{status:404,code:'VISIT_COMPANY_NOT_FOUND'});
      if (before.project_id) {
        const project=await db.query('SELECT id FROM projects WHERE id=$1 AND organization_id=$2 AND (company_id=$3 OR client_id=$3) FOR SHARE',[before.project_id,organizationId,before.company_id]);
        if (!project.rows[0]) throw Object.assign(new Error('Projeto não encontrado para esta empresa e organização.'),{status:404,code:'VISIT_PROJECT_NOT_FOUND'});
      }
      if (data.assignedTo) {
        const assigned=actors.get(data.assignedTo),role=roles.get(data.assignedTo);
        if (!assigned || !assigned.is_active || assigned.role==='client_director' || !['admin','gestor','consultor','desenvolvimento'].includes(role)) throw Object.assign(new Error('Responsável não elegível para a visita.'),{status:400,code:'VISIT_ASSIGNEE_INVALID'});
        if (['consultor','desenvolvimento'].includes(role)) {
          const assignment=before.project_id ? await db.query('SELECT 1 FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3 FOR SHARE',[organizationId,before.project_id,data.assignedTo]) : {rows:[]};
          if (!assignment.rows[0]) throw Object.assign(new Error('Responsável não elegível para a visita.'),{status:400,code:'VISIT_ASSIGNEE_INVALID'});
        }
      }
      const updated=await this.repo.update(id,organizationId,data,db);
      if (!updated) return null;
      await this.audit.create({
        userId,companyId:before.company_id,organizationId,ipAddress:context.ipAddress||null,userAgent:context.userAgent||null,
        action:'visit.update',resource:'visit',resourceId:id,details:data
      },organizationId,db);
      await this.repo.addHistory({
        visitId:id,organizationId,userId,action:data.status?'status_changed':'updated',description:data.status?'Status da visita atualizado':'Visita atualizada',
        oldValue:before,newValue:data,ipAddress:context.ipAddress,userAgent:context.userAgent
      },db);
      return updated;
    });
  }

  async delete(id: string, organizationId: string, userId: string, context: RequestAuditContext = {}) {
    return deleteVisitSafely(id, organizationId, userId, context);
  }

  async listComments(visitId: string, organizationId: string) {
    return this.repo.listComments(visitId, organizationId);
  }

  async createComment(visitId: string, data: VisitCommentInput, organizationId: string, userId: string, context: RequestAuditContext = {}) {
    return transaction(async db => {
      const actor=(await db.query('SELECT role,is_active FROM users WHERE id=$1 FOR SHARE',[userId])).rows[0];
      if (!actor || !actor.is_active || actor.role==='client_director') throw Object.assign(new Error('Sem permissão para comentar visita.'),{status:403,code:'VISIT_FORBIDDEN'});
      if (actor.role!=='admin_saas') {
        const membership=(await db.query('SELECT role FROM organization_memberships WHERE organization_id=$1 AND user_id=$2 FOR SHARE',[organizationId,userId])).rows[0];
        if (!membership || !['admin','gestor'].includes(membership.role)) throw Object.assign(new Error('Sem permissão para comentar visita.'),{status:403,code:'VISIT_FORBIDDEN'});
      }
      const visit=(await db.query('SELECT id,company_id FROM visits WHERE id=$1 AND organization_id=$2 FOR KEY SHARE',[visitId,organizationId])).rows[0];
      if (!visit) return null;
      // Legacy JSON attachments have no verified ownership or private download flow.
      // Reject new references until that flow exists; never silently discard them.
      if (data.attachments && (!Array.isArray(data.attachments) || data.attachments.length > 0)) {
        throw Object.assign(new Error('Anexos em comentários de visita estão temporariamente indisponíveis.'), {status:503,code:'VISIT_COMMENT_ATTACHMENTS_UNAVAILABLE'});
      }
      if (data.parentId) {
        const parent=await db.query('SELECT id FROM visit_comments WHERE id=$1 AND visit_id=$2 FOR KEY SHARE',[data.parentId,visitId]);
        if (!parent.rows[0]) throw Object.assign(new Error('Comentário respondido não encontrado nesta visita.'),{status:404,code:'VISIT_COMMENT_PARENT_NOT_FOUND'});
      }
      const mentions=[...new Set(data.mentions||[])].sort();
      if (mentions.length) {
        const eligible=await db.query(`SELECT u.id FROM users u JOIN organization_memberships m ON m.user_id=u.id AND m.organization_id=$1
          WHERE u.id=ANY($2::uuid[]) AND u.is_active=true ORDER BY u.id FOR SHARE OF u,m`,[organizationId,mentions]);
        if (eligible.rows.length!==mentions.length) throw Object.assign(new Error('Uma ou mais menções não pertencem à organização ou estão inativas.'),{status:400,code:'VISIT_COMMENT_MENTION_INVALID'});
      }
      const comment=await this.repo.createComment(visitId,organizationId,userId,data,db);
      if (!comment) return null;
      await this.audit.create({userId,companyId:visit.company_id,organizationId,ipAddress:context.ipAddress||null,userAgent:context.userAgent||null,
        action:'visit.comment_create',resource:'visit',resourceId:visitId,details:{commentId:comment.id,parentId:data.parentId||null}},organizationId,db);
      await this.repo.addHistory({visitId,organizationId,userId,action:'comment_added',description:'Comentário adicionado',
        newValue:{commentId:comment.id,parentId:data.parentId||null},ipAddress:context.ipAddress,userAgent:context.userAgent},db);
      return comment;
    });
  }

  private async mutateComment(operation: 'update'|'delete', visitId: string, commentId: string, organizationId: string, userId: string, context: RequestAuditContext, content?: string) {
    return transaction(async db => {
      const actor=(await db.query('SELECT role,is_active FROM users WHERE id=$1 FOR SHARE',[userId])).rows[0];
      if (!actor || !actor.is_active || actor.role==='client_director') throw Object.assign(new Error('Sem permissão para alterar comentário.'),{status:403,code:'VISIT_FORBIDDEN'});
      if (actor.role!=='admin_saas') {
        const membership=(await db.query('SELECT role FROM organization_memberships WHERE organization_id=$1 AND user_id=$2 FOR SHARE',[organizationId,userId])).rows[0];
        if (!membership || !['admin','gestor'].includes(membership.role)) throw Object.assign(new Error('Sem permissão para alterar comentário.'),{status:403,code:'VISIT_FORBIDDEN'});
      }
      const visit=(await db.query('SELECT id,company_id FROM visits WHERE id=$1 AND organization_id=$2 FOR KEY SHARE',[visitId,organizationId])).rows[0];
      if (!visit) return null;
      const comment=(await db.query('SELECT id,user_id,attachments FROM visit_comments WHERE id=$1 AND visit_id=$2 AND user_id=$3 FOR UPDATE',[commentId,visitId,userId])).rows[0];
      if (!comment) return null;
      if (operation==='delete') {
        const replies=(await db.query('SELECT EXISTS(SELECT 1 FROM visit_comments WHERE parent_id=$1) AS present',[commentId])).rows[0].present;
        const attachments=comment.attachments;
        if (replies || (attachments!=null && !(Array.isArray(attachments) && attachments.length===0)))
          throw Object.assign(new Error('Comentário possui respostas ou anexos e não pode ser excluído.'),{status:409,code:'VISIT_COMMENT_EVIDENCE_PRESERVED'});
      }
      const result=operation==='update'
        ? await this.repo.updateComment(visitId,commentId,organizationId,userId,content!,db)
        : await this.repo.deleteComment(visitId,commentId,organizationId,userId,db);
      if (!result) return null;
      const action=operation==='update'?'visit.comment_update':'visit.comment_delete';
      await this.audit.create({userId,companyId:visit.company_id,organizationId,ipAddress:context.ipAddress||null,userAgent:context.userAgent||null,
        action,resource:'visit',resourceId:visitId,details:{commentId}},organizationId,db);
      await this.repo.addHistory({visitId,organizationId,userId,action:operation==='update'?'comment_updated':'comment_deleted',
        description:operation==='update'?'Comentário editado':'Comentário excluído',newValue:{commentId},ipAddress:context.ipAddress,userAgent:context.userAgent},db);
      return result;
    });
  }

  async updateComment(visitId: string, commentId: string, content: string, organizationId: string, userId: string, context: RequestAuditContext = {}) {
    return this.mutateComment('update',visitId,commentId,organizationId,userId,context,content);
  }

  async deleteComment(visitId: string, commentId: string, organizationId: string, userId: string, context: RequestAuditContext = {}) {
    return this.mutateComment('delete',visitId,commentId,organizationId,userId,context);
  }

  async listHistory(visitId: string, organizationId: string, action?: string, limit?: number) {
    return this.repo.listHistory(visitId, organizationId, action, limit);
  }
}

