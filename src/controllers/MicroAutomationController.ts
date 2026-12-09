import { Request, Response } from 'express';
import { z } from 'zod';
import { microAutomationService } from '../services/MicroAutomationService';
import { success, unauthorized, badRequest } from '../utils/ApiResponse';

const checkInactiveSchema = z.object({
  inactiveDaysThreshold: z.coerce.number().min(1).max(90).optional(),
});

export class MicroAutomationController {
  async getLogs(req: Request, res: Response) {
    const organizationId = (req as any).user?.organizationId;
    if (!organizationId) {
      unauthorized(res);
      return;
    }

    const limit = Math.min(parseInt(req.query.limit as string || '50', 10), 100);
    const logs = await microAutomationService.getLogs(organizationId, limit);

    success(res, logs);
  }

  async checkInactiveClients(req: Request, res: Response) {
    const organizationId = (req as any).user?.organizationId;
    if (!organizationId) {
      unauthorized(res);
      return;
    }

    const parseResult = checkInactiveSchema.safeParse(req.body);
    if (!parseResult.success) {
      badRequest(res, parseResult.error.issues[0].message, 'VALIDATION_ERROR');
      return;
    }

    const result = await microAutomationService.checkInactiveClients(
      organizationId,
      parseResult.data.inactiveDaysThreshold
    );

    success(res, result);
  }
}

export const microAutomationController = new MicroAutomationController();

