import { CompanyRepository } from '../repositories/CompanyRepository';
import { AuditLogRepository } from '../repositories/AuditLogRepository';
import type { Company } from '../types';
import type { RequestAuditContext } from '../utils/requestAuditContext';

export class CompanyService {
  private repo = new CompanyRepository();
  private auditRepo = new AuditLogRepository();

  async list(organizationId: string, page = 1, limit = 50) {
    const [data, total] = await Promise.all([
      this.repo.findAll(organizationId, { page, limit }),
      this.repo.count(organizationId),
    ]);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getById(id: string, organizationId: string): Promise<Company | null> {
    return this.repo.findById(id, organizationId);
  }

  async create(data: Omit<Company, 'id' | 'createdAt' | 'updatedAt'>, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<Company> {
    const company = await this.repo.create(data, organizationId);
    await this.auditRepo.create({
      userId: actorUserId || null,
      companyId: company.id,
      organizationId,
      action: 'create_company',
      resource: 'companies',
      resourceId: company.id,
      details: { name: company.name, cnpj: company.cnpj },
      ipAddress: context.ipAddress || null,
      userAgent: context.userAgent || null,
    }, organizationId);
    return company;
  }

  async update(id: string, data: Partial<Company>, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<Company | null> {
    const company = await this.repo.update(id, data, organizationId);
    if (company) {
      await this.auditRepo.create({
        userId: actorUserId || null,
        companyId: id,
        organizationId,
        action: 'update_company',
        resource: 'companies',
        resourceId: id,
        details: data,
        ipAddress: context.ipAddress || null,
        userAgent: context.userAgent || null,
      }, organizationId);
    }
    return company;
  }

  async delete(id: string, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<boolean> {
    const deleted = await this.repo.delete(id, organizationId);
    if (deleted) {
      await this.auditRepo.create({
        userId: actorUserId || null,
        companyId: id,
        organizationId,
        action: 'delete_company',
        resource: 'companies',
        resourceId: id,
        details: {},
        ipAddress: context.ipAddress || null,
        userAgent: context.userAgent || null,
      }, organizationId);
    }
    return deleted;
  }
}

