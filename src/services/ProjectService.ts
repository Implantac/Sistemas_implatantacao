import { transaction } from '../lib/database';
import { ProjectRepository } from '../repositories/ProjectRepository';
import { AuditLogRepository } from '../repositories/AuditLogRepository';
import type { Project } from '../types';
import type { RequestAuditContext } from '../utils/requestAuditContext';

export class ProjectService {
  private repo = new ProjectRepository();
  private auditRepo = new AuditLogRepository();

  async list(organizationId: string, page = 1, limit = 50, scopedUserId: string | null = null) {
    const [data, total] = await Promise.all([
      this.repo.findAll(organizationId, { page, limit }, scopedUserId),
      this.repo.count(organizationId, scopedUserId),
    ]);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getById(id: string, organizationId: string): Promise<Project | null> {
    return this.repo.findById(id, organizationId);
  }

  async create(data: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}, assignCreator = false): Promise<Project> {
    return transaction(async (client) => {
      const project = await this.repo.create(data, organizationId, client);
      if (assignCreator && actorUserId) await client.query('INSERT INTO project_memberships(organization_id,project_id,user_id,assigned_by) VALUES($1,$2,$3,$3)',[organizationId,project.id,actorUserId]);
      await this.auditRepo.create({
        userId: actorUserId || null,
        companyId: project.companyId || null,
        organizationId,
        action: 'create_project',
        resource: 'projects',
        resourceId: project.id,
        details: { name: project.name, companyId: project.companyId },
        ipAddress: context.ipAddress || null,
        userAgent: context.userAgent || null,
      }, organizationId, client);
      return project;
    });
  }

  async update(id: string, data: Partial<Project>, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<Project | null> {
    return transaction(async (client) => {
      const project = await this.repo.update(id, data, organizationId, client);
      if (project) {
        await this.auditRepo.create({
          userId: actorUserId || null,
          companyId: project.companyId || null,
          organizationId,
          action: 'update_project',
          resource: 'projects',
          resourceId: id,
          details: data,
          ipAddress: context.ipAddress || null,
          userAgent: context.userAgent || null,
        }, organizationId, client);
      }
      return project;
    });
  }

  async delete(id: string, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<boolean> {
    return transaction(async (client) => {
      const existing = await client.query('SELECT company_id FROM projects WHERE id=$1 AND organization_id=$2 FOR UPDATE',[id,organizationId]);
      if (!existing.rows[0]) return false;
      const deleted = await this.repo.delete(id, organizationId, client);
      if (deleted) {
        await this.auditRepo.create({
          userId: actorUserId || null,
          companyId: existing.rows[0].company_id,
          organizationId,
          action: 'delete_project',
          resource: 'projects',
          resourceId: id,
          details: {},
          ipAddress: context.ipAddress || null,
          userAgent: context.userAgent || null,
        }, organizationId, client);
      }
      return deleted;
    });
  }
}

