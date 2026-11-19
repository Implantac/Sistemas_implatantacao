export type PlanCode = 'basic' | 'professional' | 'enterprise';

export interface ImplementationScoreCard {
  label: string;
  value: number;
  targetLabel: string;
}

export interface CriticalImplementation {
  id: string;
  companyName: string;
  implementationName: string;
  status: 'planned' | 'in_progress' | 'delayed' | 'blocked' | 'completed';
  currentPhase: string;
  progressPercent: number;
  riskScore: number;
  delayDays: number;
  qualityScore: number;
  blockingReason?: string;
}

export interface PhaseGateSnapshot {
  code: string;
  label: string;
  readyProjects: number;
  blockedProjects: number;
  completedChecklists: number;
  totalChecklists: number;
}

export interface ScheduleSnapshot {
  id: string;
  title: string;
  companyName: string;
  type: 'visit' | 'training' | 'meeting';
  scheduledAt: string;
  phase: string;
}

export interface TemplateSnapshot {
  key: string;
  name: string;
  segment: 'varejo' | 'industria' | 'distribuicao';
  activeImplementations: number;
  averageDurationDays: number;
  requiredTasks: number;
}

export interface ChecklistHotspot {
  implementationId: string;
  implementationName: string;
  phase: string;
  pendingRequiredItems: number;
  missingEvidenceItems: number;
  ownerName: string;
}

export interface AuditTrailItem {
  id: string;
  actorName: string;
  action: string;
  entity: string;
  occurredAt: string;
}

export interface ImplementationSaaSOverview {
  tenant: {
    name: string;
    planCode: PlanCode;
    maxUsers: number;
    usedUsers: number;
    maxImplementations: number;
    usedImplementations: number;
  };
  scorecards: ImplementationScoreCard[];
  pipeline: {
    active: number;
    delayed: number;
    blocked: number;
    goLiveReady: number;
  };
  criticalImplementations: CriticalImplementation[];
  phaseGates: PhaseGateSnapshot[];
  schedule: ScheduleSnapshot[];
  templates: TemplateSnapshot[];
  checklistHotspots: ChecklistHotspot[];
  auditTrail: AuditTrailItem[];
}
