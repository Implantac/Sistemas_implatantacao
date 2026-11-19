import { query } from '../lib/database';
import type {
  ExecutiveRadarData,
  OrganizationRadarSummary,
  ProjectRadarSnapshot,
  RiskFactor,
  EarlyWarning,
  RiskLevel,
} from '../types/radar';

interface ProjectRow {
  id: string;
  name: string;
  status: string;
  progress: number;
  start_date: string;
  end_date: string;
  forecast_date: string;
  budget: number;
  spent: number;
  company_name: string;
}

interface TaskRow {
  project_id: string;
  total: number;
  completed: number;
  overdue: number;
  blocked: number;
}

interface RiskRow {
  project_id: string;
  critical: number;
  high: number;
  open: number;
  total: number;
  max_probability: number;
  max_impact: number;
}

interface VelocityRow {
  project_id: string;
  tasks_completed_last_30d: number;
}

function calculateRiskLevel(score: number): RiskLevel {
  if (score >= 75) return 'critical';
  if (score >= 50) return 'high';
  if (score >= 25) return 'medium';
  return 'low';
}

function addDays(dateStr: string | null | undefined, days: number): string | undefined {
  if (!dateStr) return undefined;
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export class ExecutiveRadarService {
  async generate(organizationId: string): Promise<ExecutiveRadarData> {
    const orgId = organizationId;

    // Fetch all projects for the organization
    const { rows: projectRows } = await query(
      `SELECT p.id, p.name, p.status, p.progress,
              p.start_date, p.end_date, p.forecast_date,
              p.budget, p.spent,
              c.name AS company_name
       FROM projects p
       LEFT JOIN companies c ON p.company_id = c.id
       WHERE p.organization_id = $1`,
      [orgId]
    );

    // Fetch task aggregates per project
    const { rows: taskRows } = await query(
      `SELECT project_id,
              COUNT(*) AS total,
              COUNT(*) FILTER (WHERE status = 'completed') AS completed,
              COUNT(*) FILTER (WHERE due_date < NOW() AND status != 'completed') AS overdue,
              COUNT(*) FILTER (WHERE status = 'blocked') AS blocked
       FROM tasks
       WHERE organization_id = $1
       GROUP BY project_id`,
      [orgId]
    );

    // Fetch risk aggregates per project
    const { rows: riskRows } = await query(
      `SELECT project_id,
              COUNT(*) FILTER (WHERE level = 'critical') AS critical,
              COUNT(*) FILTER (WHERE level = 'high') AS high,
              COUNT(*) FILTER (WHERE status != 'resolved') AS open,
              COUNT(*) AS total,
              COALESCE(MAX(probability), 0) AS max_probability,
              COALESCE(MAX(impact), 0) AS max_impact
       FROM risks
       WHERE organization_id = $1
       GROUP BY project_id`,
      [orgId]
    );

    // Fetch velocity: tasks completed in last 30 days
    const { rows: velocityRows } = await query(
      `SELECT project_id,
              COUNT(*) AS tasks_completed_last_30d
       FROM tasks
       WHERE organization_id = $1
         AND status = 'completed'
         AND updated_at >= NOW() - INTERVAL '30 days'
       GROUP BY project_id`,
      [orgId]
    );

    // Build lookup maps
    const taskMap = new Map<string, TaskRow>();
    taskRows.forEach((r) => taskMap.set(r.project_id, r));

    const riskMap = new Map<string, RiskRow>();
    riskRows.forEach((r) => riskMap.set(r.project_id, r));

    const velocityMap = new Map<string, VelocityRow>();
    velocityRows.forEach((r) => velocityMap.set(r.project_id, r));

    // Build project snapshots
    const projects: ProjectRadarSnapshot[] = projectRows.map((p) => {
      const tasks = taskMap.get(p.id) || { total: 0, completed: 0, overdue: 0, blocked: 0 };
      const risks = riskMap.get(p.id) || { critical: 0, high: 0, open: 0, total: 0, max_probability: 0, max_impact: 0 };
      const velocity = velocityMap.get(p.id) || { tasks_completed_last_30d: 0 };

      const totalTasks = Number(tasks.total) || 0;
      const completedTasks = Number(tasks.completed) || 0;
      const overdueTasks = Number(tasks.overdue) || 0;
      const blockedTasks = Number(tasks.blocked) || 0;
      const criticalRisks = Number(risks.critical) || 0;
      const highRisks = Number(risks.high) || 0;
      const openRisks = Number(risks.open) || 0;

      const tasksPerDay = velocity.tasks_completed_last_30d / 30;
      const remainingTasks = totalTasks - completedTasks;
      const estimatedDaysRemaining = tasksPerDay > 0 ? Math.round(remainingTasks / tasksPerDay) : 0;

      const budgetUtilization = p.budget > 0 ? (p.spent / p.budget) * 100 : 0;

      // Risk score calculation (0-100)
      const overdueRatio = totalTasks > 0 ? (overdueTasks / totalTasks) * 100 : 0;
      const blockedRatio = totalTasks > 0 ? (blockedTasks / totalTasks) * 100 : 0;
      const riskExposure = risks.max_probability * risks.max_impact / 100;

      const riskFactors: RiskFactor[] = [
        {
          name: 'Tarefas Atrasadas',
          score: Math.min(overdueRatio * 2, 100),
          weight: 0.25,
          description: `${overdueTasks} tarefas atrasadas de ${totalTasks} total`,
        },
        {
          name: 'Tarefas Bloqueadas',
          score: Math.min(blockedRatio * 2, 100),
          weight: 0.15,
          description: `${blockedTasks} tarefas bloqueadas`,
        },
        {
          name: 'Riscos Críticos',
          score: Math.min(criticalRisks * 20 + highRisks * 10, 100),
          weight: 0.25,
          description: `${criticalRisks} críticos, ${highRisks} altos`,
        },
        {
          name: 'Exposição a Riscos',
          score: Math.min(riskExposure, 100),
          weight: 0.15,
          description: `Probabilidade máxima ${risks.max_probability}%, impacto máximo ${risks.max_impact}%`,
        },
        {
          name: 'Orçamento',
          score: budgetUtilization > 100 ? Math.min((budgetUtilization - 100) * 5, 100) : 0,
          weight: 0.20,
          description: budgetUtilization > 100
            ? `Orçamento estourado em ${(budgetUtilization - 100).toFixed(1)}%`
            : `Aderência orçamentária OK (${budgetUtilization.toFixed(1)}%)`,
        },
      ];

      const riskScore = Math.round(
        riskFactors.reduce((sum, f) => sum + f.score * f.weight, 0)
      );

      const today = new Date().toISOString().split('T')[0];
      const endDate = p.end_date || p.forecast_date;
      const daysToCompletion = estimatedDaysRemaining;
      const completionForecast = addDays(today, estimatedDaysRemaining);

      // SLA compliance: days remaining vs planned end date
      let slaCompliance = 100;
      if (endDate && completionForecast) {
        const planned = new Date(endDate).getTime();
        const forecast = new Date(completionForecast).getTime();
        const diff = forecast - planned;
        if (diff > 0) {
          const totalDuration = planned - new Date(p.start_date || today).getTime();
          slaCompliance = Math.max(0, 100 - (diff / totalDuration) * 100);
        }
      }
      slaCompliance = Math.round(slaCompliance);

      return {
        projectId: p.id,
        projectName: p.name,
        companyName: p.company_name || '',
        status: p.status,
        progress: p.progress || 0,
        forecastDate: p.forecast_date,
        endDate: p.end_date,
        budget: p.budget || 0,
        spent: p.spent || 0,
        riskScore,
        riskLevel: calculateRiskLevel(riskScore),
        completionForecast,
        daysToCompletion,
        budgetUtilization: Math.round(budgetUtilization),
        slaCompliance,
        riskFactors,
        totalTasks,
        completedTasks,
        overdueTasks,
        blockedTasks,
        criticalRisks,
        highRisks,
        openRisks,
        tasksPerDay: Math.round(tasksPerDay * 100) / 100,
        estimatedDaysRemaining,
      };
    });

    // Build organization summary
    const totalProjects = projects.length;
    const activeProjects = projects.filter((p) => p.status === 'in_progress').length;
    const completedProjects = projects.filter((p) => p.status === 'completed').length;
    const delayedProjects = projects.filter((p) => p.slaCompliance < 100).length;
    const atRiskProjects = projects.filter((p) => p.riskLevel === 'high' || p.riskLevel === 'critical').length;

    const averageRiskScore = totalProjects > 0
      ? Math.round(projects.reduce((s, p) => s + p.riskScore, 0) / totalProjects)
      : 0;
    const averageProgress = totalProjects > 0
      ? Math.round(projects.reduce((s, p) => s + p.progress, 0) / totalProjects)
      : 0;
    const averageBudgetUtilization = totalProjects > 0
      ? Math.round(projects.reduce((s, p) => s + p.budgetUtilization, 0) / totalProjects)
      : 0;
    const averageSlaCompliance = totalProjects > 0
      ? Math.round(projects.reduce((s, p) => s + p.slaCompliance, 0) / totalProjects)
      : 0;

    const totalTasks = projects.reduce((s, p) => s + p.totalTasks, 0);
    const totalCompletedTasks = projects.reduce((s, p) => s + p.completedTasks, 0);
    const totalOverdueTasks = projects.reduce((s, p) => s + p.overdueTasks, 0);

    const totalRisks = projects.reduce((s, p) => s + p.openRisks, 0);
    const totalCriticalRisks = projects.reduce((s, p) => s + p.criticalRisks, 0);
    const totalHighRisks = projects.reduce((s, p) => s + p.highRisks, 0);
    const totalOpenRisks = projects.reduce((s, p) => s + p.openRisks, 0);

    const revenueAtRisk = projects
      .filter((p) => p.riskLevel === 'high' || p.riskLevel === 'critical')
      .reduce((s, p) => s + p.budget, 0);

    const projectsByStatus: Record<string, number> = {};
    projects.forEach((p) => {
      projectsByStatus[p.status] = (projectsByStatus[p.status] || 0) + 1;
    });

    const riskDistribution: Record<RiskLevel, number> = { low: 0, medium: 0, high: 0, critical: 0 };
    projects.forEach((p) => {
      riskDistribution[p.riskLevel]++;
    });

    // Early warnings
    const earlyWarnings: EarlyWarning[] = [];
    projects.forEach((p) => {
      if (p.riskScore >= 50) {
        earlyWarnings.push({
          projectId: p.projectId,
          projectName: p.projectName,
          type: 'risk_spike',
          severity: p.riskLevel,
          message: `Score de risco elevado: ${p.riskScore}/100`,
          metric: p.riskScore,
          threshold: 50,
          recommendation: 'Revisar riscos críticos e tarefas bloqueadas imediatamente',
        });
      }
      if (p.budgetUtilization > 100) {
        earlyWarnings.push({
          projectId: p.projectId,
          projectName: p.projectName,
          type: 'budget_overrun',
          severity: p.budgetUtilization > 120 ? 'critical' : 'high',
          message: `Orçamento estourado em ${p.budgetUtilization}%`,
          metric: p.budgetUtilization,
          threshold: 100,
          recommendation: 'Revisar planejamento financeiro e identificar gargalos de custo',
        });
      }
      if (p.slaCompliance < 80) {
        earlyWarnings.push({
          projectId: p.projectId,
          projectName: p.projectName,
          type: 'delay',
          severity: p.slaCompliance < 50 ? 'critical' : 'high',
          message: `Previsão de atraso de ${Math.round(100 - p.slaCompliance)}%`,
          metric: p.slaCompliance,
          threshold: 80,
          recommendation: 'Acelerar execução ou renegociar prazos com o cliente',
        });
      }
      if (p.blockedTasks > 0 && p.blockedTasks / Math.max(p.totalTasks, 1) > 0.2) {
        earlyWarnings.push({
          projectId: p.projectId,
          projectName: p.projectName,
          type: 'blocked',
          severity: 'high',
          message: `${p.blockedTasks} tarefas bloqueadas (>20%)`,
          metric: p.blockedTasks,
          threshold: Math.max(1, Math.round(p.totalTasks * 0.2)),
          recommendation: 'Desbloquear dependências críticas e realocar recursos',
        });
      }
    });

    // Sort warnings by severity
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    earlyWarnings.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

    const summary: OrganizationRadarSummary = {
      totalProjects,
      activeProjects,
      completedProjects,
      delayedProjects,
      atRiskProjects,
      averageRiskScore,
      averageProgress,
      averageBudgetUtilization,
      averageSlaCompliance,
      totalTasks,
      completedTasks: totalCompletedTasks,
      overdueTasks: totalOverdueTasks,
      totalRisks,
      criticalRisks: totalCriticalRisks,
      highRisks: totalHighRisks,
      openRisks: totalOpenRisks,
      teamUtilization: totalTasks > 0 ? Math.round((totalCompletedTasks / totalTasks) * 100) : 0,
      revenueAtRisk,
      projectsByStatus,
      riskDistribution,
      earlyWarnings: earlyWarnings.slice(0, 10),
    };

    return {
      organizationId: orgId,
      generatedAt: new Date().toISOString(),
      summary,
      projects: projects.sort((a, b) => b.riskScore - a.riskScore),
    };
  }
}

