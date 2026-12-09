import { RiskRepository } from '../repositories/RiskRepository';
import { AuditLogRepository } from '../repositories/AuditLogRepository';
import type { Risk } from '../types';
import type { RequestAuditContext } from '../utils/requestAuditContext';

export class RiskService {
  private repo = new RiskRepository();
  private auditRepo = new AuditLogRepository();

  async list(organizationId: string, page = 1, limit = 50, filters?: { projectId?: string; companyId?: string }) {
    const [data, total] = await Promise.all([
      this.repo.findAll(organizationId, { page, limit }, filters),
      this.repo.count(organizationId, filters),
    ]);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) || 1 };
  }

  async getById(id: string, organizationId: string): Promise<Risk | null> {
    return this.repo.findById(id, organizationId);
  }

  async create(data: Omit<Risk, 'id' | 'createdAt' | 'updatedAt'>, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<Risk> {
    const risk = await this.repo.create(data, organizationId);
    await this.auditRepo.create({
      userId: actorUserId || null,
      companyId: risk.companyId || null,
      organizationId,
      action: 'create_risk',
      resource: 'risks',
      resourceId: risk.id,
      details: { title: risk.title, level: risk.level },
      ipAddress: context.ipAddress || null,
      userAgent: context.userAgent || null,
    }, organizationId);
    return risk;
  }

  async update(id: string, data: Partial<Risk>, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<Risk | null> {
    const risk = await this.repo.update(id, data, organizationId);
    if (risk) {
      await this.auditRepo.create({
        userId: actorUserId || null,
        companyId: risk.companyId || null,
        organizationId,
        action: 'update_risk',
        resource: 'risks',
        resourceId: id,
        details: data,
        ipAddress: context.ipAddress || null,
        userAgent: context.userAgent || null,
      }, organizationId);
    }
    return risk;
  }

  async delete(id: string, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<boolean> {
    const deleted = await this.repo.delete(id, organizationId);
    if (deleted) {
      await this.auditRepo.create({
        userId: actorUserId || null,
        companyId: null,
        organizationId,
        action: 'delete_risk',
        resource: 'risks',
        resourceId: id,
        details: {},
        ipAddress: context.ipAddress || null,
        userAgent: context.userAgent || null,
      }, organizationId);
    }
    return deleted;
  }
}

