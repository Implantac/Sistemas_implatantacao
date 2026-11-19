import { UserRepository } from '../repositories/UserRepository';
import { AuditLogRepository } from '../repositories/AuditLogRepository';
import type { User } from '../types';
import type { RequestAuditContext } from '../utils/requestAuditContext';

export class UserService {
  private repo = new UserRepository();
  private auditRepo = new AuditLogRepository();

  async list(organizationId: string, page = 1, limit = 50) {
    const [data, total] = await Promise.all([
      this.repo.findAll(organizationId, { page, limit }),
      this.repo.count(organizationId),
    ]);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) || 1 };
  }

  async getById(id: string, organizationId: string): Promise<User | null> {
    return this.repo.findById(id, organizationId);
  }

  async create(data: Omit<User, 'id' | 'createdAt' | 'updatedAt'> & { password: string }, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<User> {
    const exists = await this.repo.existsEmail(data.email);
    if (exists) {
      throw Object.assign(new Error('Email ja cadastrado'), { statusCode: 409 });
    }

    const user = await this.repo.create(data, organizationId);
    await this.auditRepo.create({
      userId: actorUserId || null,
      companyId: user.companyId || null,
      organizationId,
      action: 'create_user',
      resource: 'users',
      resourceId: user.id,
      details: { email: user.email, role: user.role },
      ipAddress: context.ipAddress || null,
      userAgent: context.userAgent || null,
    }, organizationId);
    return user;
  }

  async update(id: string, data: Partial<User> & { password?: string }, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<User | null> {
    if (data.email) {
      const exists = await this.repo.existsEmail(data.email, id);
      if (exists) {
        throw Object.assign(new Error('Email ja cadastrado por outro usuario'), { statusCode: 409 });
      }
    }

    const user = await this.repo.update(id, data, organizationId);
    if (user) {
      await this.auditRepo.create({
        userId: actorUserId || null,
        companyId: user.companyId || null,
        organizationId,
        action: 'update_user',
        resource: 'users',
        resourceId: id,
        details: data,
        ipAddress: context.ipAddress || null,
        userAgent: context.userAgent || null,
      }, organizationId);
    }
    return user;
  }

  async delete(id: string, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<boolean> {
    const deleted = await this.repo.delete(id, organizationId);
    if (deleted) {
      await this.auditRepo.create({
        userId: actorUserId || null,
        companyId: null,
        organizationId,
        action: 'delete_user',
        resource: 'users',
        resourceId: id,
        details: {},
        ipAddress: context.ipAddress || null,
        userAgent: context.userAgent || null,
      }, organizationId);
    }
    return deleted;
  }
}

