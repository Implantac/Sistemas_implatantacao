import type { Request, Response } from 'express';
import { ExecutiveRadarService } from '../services/ExecutiveRadarService';
import { success, notFound } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';

export class ExecutiveRadarController {
  private service = new ExecutiveRadarService();

  getRadar = asyncHandler(async (req: Request, res: Response) => {
    const user = (req as AuthenticatedRequest).user;
    const radar = await this.service.generate(user.organizationId);
    success(res, radar);
  });

  getProjectSnapshot = asyncHandler(async (req: Request, res: Response) => {
    const user = (req as AuthenticatedRequest).user;
    const projectId = String(req.params.id);
    const radar = await this.service.generate(user.organizationId);
    const snapshot = radar.projects.find((p) => p.projectId === projectId);
    if (!snapshot) {
      notFound(res, 'Projeto nao encontrado no radar');
      return;
    }
    success(res, snapshot);
  });
}

