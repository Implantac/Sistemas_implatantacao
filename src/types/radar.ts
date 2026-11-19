export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface RiskFactor {
  name: string;
  score: number; // 0-100
  weight: number;
  description: string;
}

export interface ProjectRadarSnapshot {
  projectId: string;
  projectName: string;
  companyName: string;
  status: string;
  progress: number;
  forecastDate?: string;
  endDate?: string;
  budget: number;
  spent: number;

  // Calculated metrics
  riskScore: number; // 0-100
  riskLevel: RiskLevel;
  completionForecast?: string; // predicted completion date
  daysToCompletion: number;
  budgetUtilization: number; // 0-100
  slaCompliance: number; // 0-100

  // Component breakdown
  riskFactors: RiskFactor[];

  // Counts
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  blockedTasks: number;
  criticalRisks: number;
  highRisks: number;
  openRisks: number;

  // Velocity
  tasksPerDay: number;
  estimatedDaysRemaining: number;
}

export interface OrganizationRadarSummary {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  delayedProjects: number;
  atRiskProjects: number;

  averageRiskScore: number;
  averageProgress: number;
  averageBudgetUtilization: number;
  averageSlaCompliance: number;

  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;

  totalRisks: number;
  criticalRisks: number;
  highRisks: number;
  openRisks: number;

  teamUtilization: number; // estimated
  revenueAtRisk: number; // sum of budgets from at-risk projects

  // Trends
  projectsByStatus: Record<string, number>;
  riskDistribution: Record<RiskLevel, number>;

  // Early warnings
  earlyWarnings: EarlyWarning[];
}

export interface EarlyWarning {
  projectId: string;
  projectName: string;
  type: 'delay' | 'budget_overrun' | 'blocked' | 'risk_spike' | 'slippage';
  severity: RiskLevel;
  message: string;
  metric: number;
  threshold: number;
  recommendation: string;
}

export interface ExecutiveRadarData {
  organizationId: string;
  generatedAt: string;
  summary: OrganizationRadarSummary;
  projects: ProjectRadarSnapshot[];
}

