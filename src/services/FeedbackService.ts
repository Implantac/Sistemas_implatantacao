import { FeedbackRepository, type FeedbackInput } from '../repositories/FeedbackRepository';

export class FeedbackService {
  private repo = new FeedbackRepository();

  async list(organizationId: string, page: number, limit: number) {
    const [data, total] = await Promise.all([
      this.repo.findAll(organizationId, { page, limit }),
      this.repo.count(organizationId),
    ]);
    return { data, total };
  }

  async getById(id: string, organizationId: string) {
    return this.repo.findById(id, organizationId);
  }

  async create(data: FeedbackInput & { organizationId: string }) {
    return this.repo.create(data);
  }

  async update(id: string, organizationId: string, updates: Partial<FeedbackInput>) {
    return this.repo.update(id, organizationId, updates);
  }

  async delete(id: string, organizationId: string) {
    return this.repo.delete(id, organizationId);
  }
}

