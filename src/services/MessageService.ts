import { MessageRepository, type MessageInput } from '../repositories/MessageRepository';

export class MessageService {
  private repo = new MessageRepository();

  async list(organizationId: string, page: number, limit: number, projectId?: string, companyId?: string) {
    return this.repo.list(organizationId, page, limit, projectId, companyId);
  }

  async getById(id: string, organizationId: string) {
    return this.repo.getById(id, organizationId);
  }

  async create(data: MessageInput, organizationId: string) {
    return this.repo.create({ ...data, organizationId });
  }

  async delete(id: string, organizationId: string) {
    return this.repo.delete(id, organizationId);
  }
}

