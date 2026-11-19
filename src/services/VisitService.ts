import { VisitRepository, type VisitCommentInput, type VisitInput } from '../repositories/VisitRepository';
import { AuditLogRepository } from '../repositories/AuditLogRepository';
import type { RequestAuditContext } from '../utils/requestAuditContext';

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
    const created = await this.repo.create({ ...data, createdBy: userId, organizationId });
    await this.audit.create({
      userId, companyId: data.companyId, organizationId, ipAddress: context.ipAddress || null, userAgent: context.userAgent || null,
      action: 'visit.create', resource: 'visit', resourceId: created.id,
      details: { title: data.title }
    }, organizationId);
    await this.repo.addHistory({
      visitId: created.id,
      organizationId,
      userId,
      action: 'created',
      description: 'Visita criada',
      newValue: created,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
    return created;
  }

  async update(id: string, data: Partial<VisitInput>, organizationId: string, userId: string, context: RequestAuditContext = {}) {
    const before = await this.repo.getById(id, organizationId);
    const updated = await this.repo.update(id, organizationId, data);
    if (updated) {
      await this.audit.create({
        userId, companyId: data.companyId || updated.company_id, organizationId, ipAddress: context.ipAddress || null, userAgent: context.userAgent || null,
        action: 'visit.update', resource: 'visit', resourceId: id,
        details: data
      }, organizationId);
      await this.repo.addHistory({
        visitId: id,
        organizationId,
        userId,
        action: data.status ? 'status_changed' : 'updated',
        description: data.status ? 'Status da visita atualizado' : 'Visita atualizada',
        oldValue: before,
        newValue: data,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      });
    }
    return updated;
  }

  async delete(id: string, organizationId: string, userId: string, context: RequestAuditContext = {}) {
    const existing = await this.repo.getById(id, organizationId);
    if (!existing) return null;
    const deleted = await this.repo.delete(id, organizationId);
    if (deleted) {
      await this.audit.create({
        userId, companyId: existing.company_id, organizationId, ipAddress: context.ipAddress || null, userAgent: context.userAgent || null,
        action: 'visit.delete', resource: 'visit', resourceId: id,
        details: {}
      }, organizationId);
    }
    return deleted;
  }

  async listComments(visitId: string, organizationId: string) {
    return this.repo.listComments(visitId, organizationId);
  }

  async createComment(visitId: string, data: VisitCommentInput, organizationId: string, userId: string, context: RequestAuditContext = {}) {
    const comment = await this.repo.createComment(visitId, organizationId, userId, data);
    if (!comment) return null;
    await this.repo.addHistory({
      visitId,
      organizationId,
      userId,
      action: 'comment_added',
      description: 'Comentario adicionado',
      newValue: { commentId: comment.id, parentId: data.parentId || null },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
    return comment;
  }

  async updateComment(visitId: string, commentId: string, content: string, organizationId: string, userId: string) {
    return this.repo.updateComment(visitId, commentId, organizationId, userId, content);
  }

  async deleteComment(visitId: string, commentId: string, organizationId: string, userId: string) {
    return this.repo.deleteComment(visitId, commentId, organizationId, userId);
  }

  async listHistory(visitId: string, organizationId: string, action?: string, limit?: number) {
    return this.repo.listHistory(visitId, organizationId, action, limit);
  }
}

