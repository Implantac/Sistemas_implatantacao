import type { PoolClient } from 'pg';
import { transaction } from '../lib/database';
import { UserRepository } from '../repositories/UserRepository';
import { AuditLogRepository } from '../repositories/AuditLogRepository';
import type { User } from '../types';
import type { RequestAuditContext } from '../utils/requestAuditContext';

export class UserService {
  private repo = new UserRepository();
  private auditRepo = new AuditLogRepository();

  async list(organizationId: string, page = 1, limit = 50) {
    const [data, total] = await Promise.all([this.repo.findAll(organizationId, { page, limit }), this.repo.count(organizationId)]);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) || 1 };
  }
  async getById(id: string, organizationId: string): Promise<User | null> {
    return this.repo.findById(id, organizationId);
  }

  private async lockActiveAdmin(client: PoolClient, actorUserId: string | undefined, organizationId: string) {
    if (!actorUserId) throw Object.assign(new Error('Administrador não identificado.'), {statusCode: 403, code: 'FORBIDDEN'});
    // Block a concurrent downgrade/deactivation of this administrator until the
    // operation and its audit event commit (or roll back).
    const result = await client.query(`SELECT u.id FROM users u JOIN organizations o ON o.id=$2
      WHERE u.id=$1 AND u.is_active=true AND u.role='admin_saas' FOR SHARE OF u`, [actorUserId, organizationId]);
    if (!result.rows[0]) throw Object.assign(new Error('Administrador não está ativo.'), {statusCode: 403, code: 'FORBIDDEN'});
  }

  async create(data: Omit<User, 'id' | 'createdAt' | 'updatedAt'> & { password: string }, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<User> {
    return transaction(async client => {
      await this.lockActiveAdmin(client, actorUserId, organizationId);
      if (await this.repo.existsEmail(data.email, undefined, client)) throw Object.assign(new Error('Email ja cadastrado'), {statusCode: 409});
      const user = await this.repo.create(data, organizationId, client);
      await this.auditRepo.create({userId: actorUserId || null, companyId: user.companyId || null, organizationId, action:'create_user', resource:'users', resourceId:user.id, details:{email:user.email,role:user.role}, ipAddress:context.ipAddress || null, userAgent:context.userAgent || null}, organizationId, client);
      return user;
    });
  }

  async update(id: string, data: Partial<User> & { password?: string }, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<User | null> {
    return transaction(async client => {
      await this.lockActiveAdmin(client, actorUserId, organizationId);
      if (data.email && await this.repo.existsEmail(data.email, id, client)) throw Object.assign(new Error('Email ja cadastrado por outro usuario'), {statusCode: 409});
      const user = await this.repo.update(id, data, organizationId, client);
      if (user) {
        const { password: _password, ...safeDetails } = data;
        await this.auditRepo.create({userId:actorUserId || null, companyId:user.companyId || null, organizationId, action:'update_user', resource:'users', resourceId:id, details:safeDetails, ipAddress:context.ipAddress || null, userAgent:context.userAgent || null}, organizationId, client);
      }
      return user;
    });
  }

  async delete(id: string, organizationId: string, actorUserId?: string, context: RequestAuditContext = {}): Promise<boolean> {
    return transaction(async client => {
      await this.lockActiveAdmin(client, actorUserId, organizationId);
      const deleted = await this.repo.delete(id, organizationId, client);
      if (deleted) await this.auditRepo.create({userId:actorUserId || null, companyId:null, organizationId, action:'delete_user', resource:'users', resourceId:id, details:{}, ipAddress:context.ipAddress || null, userAgent:context.userAgent || null}, organizationId, client);
      return deleted;
    });
  }
}
