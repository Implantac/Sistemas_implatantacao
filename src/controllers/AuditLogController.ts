import type { Request, Response } from 'express';
import { AuditLogRepository } from '../repositories/AuditLogRepository';
import { asyncHandler } from '../utils/asyncHandler';
import { success } from '../utils/ApiResponse';

export class AuditLogController {
  private repository = new AuditLogRepository();

  list = asyncHandler(async (req: Request, res: Response) => {
    const page = Math.max(parseInt(String(req.query.page || '1'), 10), 1);
    const limit = Math.min(Math.max(parseInt(String(req.query.limit || '50'), 10), 1), 200);
    const organizationId = req.organizationId;

    if (!organizationId) {
      res.status(400).json({ success: false, message: 'organizationId ausente no token', code: 'MISSING_ORGANIZATION_ID' });
      return;
    }

    const [data, total] = await Promise.all([
      this.repository.findAll(organizationId, { page, limit }),
      this.repository.count(organizationId),
    ]);

    success(res, data, 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
  });
}

