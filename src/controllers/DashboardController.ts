import type { Request, Response } from 'express';
import { query } from '../lib/database';
import { asyncHandler } from '../utils/asyncHandler';

export class DashboardController {
  getSummary = asyncHandler(async (req: Request, res: Response) => {
    const organizationId = req.organizationId;
    if (!organizationId) {
      res.status(400).json({ success: false, message: 'organizationId ausente no token', code: 'MISSING_ORGANIZATION_ID' });
      return;
    }

    const count = async (sql: string, params: unknown[] = [organizationId]) => {
      try {
        const { rows } = await query(sql, params);
        return Number(rows[0]?.count || 0);
      } catch {
        return 0;
      }
    };

    const [
      activeProjects,
      delayedProjects,
      activeConsultants,
      scheduledTrainings,
      pendingChecklistItems,
      projectsNearGoLive,
      projectRows,
    ] = await Promise.all([
      count("SELECT COUNT(*)::int AS count FROM projects WHERE organization_id = $1 AND status IN ('planning', 'in_progress', 'review')"),
      count("SELECT COUNT(*)::int AS count FROM projects WHERE organization_id = $1 AND (status = 'delayed' OR (end_date IS NOT NULL AND end_date < CURRENT_DATE AND status <> 'completed'))"),
      count("SELECT COUNT(*)::int AS count FROM users WHERE organization_id = $1 AND role IN ('consultant', 'project_manager', 'admin_saas') AND is_active = true"),
      count("SELECT COUNT(*)::int AS count FROM training_modules WHERE organization_id = $1 AND start_date >= CURRENT_DATE"),
      count("SELECT COUNT(*)::int AS count FROM tasks WHERE organization_id = $1 AND status IN ('pending', 'blocked')"),
      count("SELECT COUNT(*)::int AS count FROM projects WHERE organization_id = $1 AND end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days' AND status <> 'completed'"),
      query(
        `SELECT id, name, status, progress,
                end_date AS "endDate",
                forecast_date AS "forecastDate"
         FROM projects
         WHERE organization_id = $1
         ORDER BY updated_at DESC
         LIMIT 8`,
        [organizationId]
      ).catch(() => ({ rows: [] })),
    ]);

    res.json({
      activeProjects,
      delayedProjects,
      activeConsultants,
      scheduledTrainings,
      loggedHours: 0,
      pendingChecklistItems,
      projectsNearGoLive,
      executiveProjects: projectRows.rows,
    });
  });
}

