export interface Company {
  id: string;
  organizationId?: string;
  name: string;
  fantasyName: string;
  cnpj: string;
  segment?: string;
  implantedSystem?: string;
  responsibleName?: string;
  email: string;
  phone: string;
  status?: 'lead' | 'active' | 'on_hold' | 'inactive';
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
  };
  contractData?: {
    startDate: string;
    endDate: string;
    value: number;
    status: 'active' | 'inactive' | 'suspended';
  };
  createdAt: string;
  updatedAt: string;
}

import type { AppUserRole } from '../utils/userRoles';

export interface User {
  id: string;
  name: string;
  email: string;
  role: AppUserRole;
  avatar?: string;
  companyId: string;
  organizationId?: string;
  accessScope?: 'internal' | 'partner' | 'client';
  permissions: string[];
  isActive: boolean;
  lastLogin?: string;
  password?: string;
  phone?: string;
  department?: string;
  birthDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  companyId: string;
  organizationId?: string;
  clientId?: string;
  systemName?: string;
  forecastDate?: string;
  consultantResponsibleId?: string;
  methodologyId?: string;
  templateId?: string;
  playbookId?: string;
  status: 'planning' | 'in_progress' | 'review' | 'completed' | 'delayed' | 'cancelled';
  progress: number;
  startDate: string;
  endDate: string;
  budget: number;
  spent: number;
  manager: User;
  managerId?: string;
  team: User[];
  phases: ProjectPhase[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectPhase {
  id: string;
  name: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'blocked';
  progress: number;
  startDate: string;
  endDate: string;
  tasks: Task[];
  dependencies: string[];
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'blocked';
  priority: 'low' | 'medium' | 'high' | 'critical';
  assignee: User;
  reporter: User;
  assigneeId?: string;
  reporterId?: string;
  dueDate: string;
  projectId: string;
  phaseId?: string;
  taskOrder?: number;
  progress: number;
  tags: string[];
  comments: TaskComment[];
  attachments: string[];
  estimatedHours: number;
  actualHours: number;
  createdAt: string;
  updatedAt: string;
}

export interface TaskComment {
  id: string;
  content: string;
  author: User;
  createdAt: string;
  updatedAt?: string;
}

export interface Risk {
  id: string;
  title: string;
  description: string;
  level: 'low' | 'medium' | 'high' | 'critical';
  status: 'identified' | 'analyzing' | 'mitigating' | 'resolved' | 'accepted';
  probability: number;
  impact: number;
  riskScore: number;
  mitigation: string;
  actionPlan: ActionPlan[];
  owner: User;
  projectId: string;
  companyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActionPlan {
  id: string;
  description: string;
  responsible: User;
  dueDate: string;
  status: 'pending' | 'in_progress' | 'completed';
  createdAt: string;
}

export interface Message {
  id: string;
  content: string;
  sender: User;
  recipients: User[];
  timestamp: string;
  type: 'text' | 'file' | 'system' | 'mention';
  projectId?: string;
  companyId: string;
  attachments?: MessageAttachment[];
  mentions?: User[];
  isRead: boolean;
  parentId?: string;
}

export interface MessageAttachment {
  id: string;
  name: string;
  url: string;
  type: string;
  size: number;
}

export interface KPI {
  title: string;
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  change: number;
  target?: number;
  period: string;
  companyId?: string;
}

export interface TrainingModule {
  id: string;
  title: string;
  module: 'Comercial' | 'Estoque' | 'Faturamento' | 'Industrial' | 'Producao' | 'GRH' | 'Imobilizado' | 'Pagar' | 'Receber' | 'Tesouraria' | 'Integra_Fiscal' | 'MDFe' | 'CTe';
  description: string;
  type: 'video' | 'document' | 'quiz' | 'interactive' | 'presencial' | 'remoto';
  content: string;
  duration: number;
  companyId: string;
  projectId?: string;
  isRequired: boolean;
  order: number;
  responsibleUserId?: string;
  participants?: string[];
  startDate?: string;
  startTime?: string;
  createTask?: boolean;
  createCalendarEvent?: boolean;
  createVisit?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TrainingProgress {
  id: string;
  userId: string;
  moduleId: string;
  status: 'not_started' | 'in_progress' | 'completed';
  progress: number;
  score?: number;
  startedAt?: string;
  completedAt?: string;
  attempts: number;
}

export interface AuditLog {
  id: string;
  userId: string | null;
  companyId: string | null;
  organizationId: string | null;
  action: string;
  resource: string;
  resourceId: string | null;
  details: Record<string, any>;
  previousValue?: Record<string, any> | null;
  newValue?: Record<string, any> | null;
  severity?: 'info' | 'warning' | 'critical';
  source?: string;
  ipAddress: string | null;
  userAgent: string | null;
  timestamp: string;
}

export interface Feedback {
  id: string;
  userId: string;
  companyId: string;
  projectId?: string;
  type: 'satisfaction' | 'bug_report' | 'feature_request' | 'general';
  rating: number;
  title: string;
  description: string;
  category: string;
  status: 'open' | 'in_review' | 'resolved' | 'closed';
  createdAt: string;
  updatedAt: string;
}

export interface Integration {
  id: string;
  name: string;
  type: 'jira' | 'trello' | 'slack' | 'teams' | 'calendar' | 'bi_tool';
  companyId: string;
  config: Record<string, any>;
  isActive: boolean;
  lastSync?: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  companyId: string;
  organizationId?: string;
  type:
    | 'task_assigned'
    | 'deadline_approaching'
    | 'risk_identified'
    | 'message_received'
    | 'system'
    | 'automation'
    | 'project_update'
    | 'visit_update'
    | 'time_log_update'
    | 'document_update';
  title: string;
  message: string;
  isRead: boolean;
  actionUrl?: string;
  readAt?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface Report {
  id: string;
  name: string;
  type: 'progress' | 'financial' | 'team_performance' | 'risks' | 'satisfaction' | 'custom';
  companyId: string;
  projectId?: string;
  config: ReportConfig;
  schedule?: ReportSchedule;
  createdBy: User;
  createdAt: string;
  updatedAt: string;
}

export interface ReportConfig {
  dateRange: {
    start: string;
    end: string;
  };
  filters: Record<string, any>;
  charts: string[];
  includeDetails: boolean;
  format: 'pdf' | 'excel' | 'json';
}

export interface ReportSchedule {
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly';
  recipients: string[];
  isActive: boolean;
  nextRun: string;
}

export interface Visit {
  id: string;
  title: string;
  description?: string;
  companyId: string;
  organizationId?: string;
  projectId?: string;
  clientName: string;
  clientContact?: string;
  address: string;
  scheduledDate: string;
  duration: number; // in minutes
  status: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignedTo?: User;
  createdBy: User;
  notes?: string;
  checklist: ChecklistItem[];
  attachments: VisitAttachment[];
  location?: {
    lat: number;
    lng: number;
    formattedAddress: string;
  };
  reminderSent: boolean;
  completedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface VisitAttachment {
  id: string;
  name: string;
  url: string;
  type: string;
  size?: number;
  uploadedAt?: string;
  uploadedBy?: string;
}

export interface VisitColumn {
  id: string;
  title: string;
  status: Visit['status'];
  visits: Visit[];
  color: string;
  icon?: string;
  bgColor?: string;
}

export interface VisitHistory {
  id: string;
  visitId: string;
  userId?: string;
  user?: User;
  action: 'created' | 'updated' | 'status_changed' | 'deleted' | 'comment_added' | 'attachment_added';
  fieldName?: string;
  oldValue?: string;
  newValue?: string;
  description: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface VisitComment {
  id: string;
  visitId: string;
  userId: string;
  user: User;
  content: string;
  mentions: string[]; // array of user IDs
  mentionedUsers?: User[]; // populated user objects
  attachments: VisitAttachment[];
  parentId?: string;
  replies?: VisitComment[];
  isEdited: boolean;
  editedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VisitNotificationSettings {
  enabled: boolean;
  reminderTimes: number[]; // minutes before visit (e.g., [1440, 60] for 24h and 1h)
  notifyAssignee: boolean;
  notifyCreator: boolean;
  notifyOnComment: boolean;
  notifyOnStatusChange: boolean;
}

export interface VisitReportConfig {
  title: string;
  dateRange: {
    start: string;
    end: string;
  };
  filters: {
    status?: Visit['status'][];
    priority?: Visit['priority'][];
    assignedTo?: string[];
    companyId?: string;
    projectId?: string;
  };
  includeFields: {
    basicInfo: boolean;
    checklist: boolean;
    attachments: boolean;
    comments: boolean;
    history: boolean;
    location: boolean;
  };
  groupBy?: 'status' | 'priority' | 'assignee' | 'date';
  format: 'pdf' | 'excel' | 'csv';
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource: Visit;
  allDay?: boolean;
}

export type PlatformAccessRole =
  | 'admin'
  | 'gestor'
  | 'consultor'
  | 'suporte'
  | 'desenvolvimento'
  | 'pos_venda'
  | 'financeiro'
  | 'cliente';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  legalName?: string;
  cnpj?: string;
  email?: string;
  phone?: string;
  website?: string;
  plan: 'starter' | 'growth' | 'enterprise' | 'internal';
  status: 'active' | 'trial' | 'suspended' | 'cancelled';
  settings: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMembership {
  id: string;
  organizationId: string;
  userId: string;
  role: PlatformAccessRole;
  isPrimary: boolean;
  permissions?: string[];
  preferences?: Record<string, unknown>;
  createdAt: string;
}

export interface OrganizationMembershipSummary extends OrganizationMembership {
  userName?: string;
  userEmail?: string;
  userAvatar?: string;
  isActive?: boolean;
}

export interface TenantAccessSnapshot {
  organizationId: string;
  userId: string;
  role: PlatformAccessRole;
  permissions: string[];
}

export interface UserOrganization {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  role: PlatformAccessRole;
  isPrimary: boolean;
}

export interface OrganizationInvitation {
  id: string;
  organizationId: string;
  invitedEmail: string;
  role: PlatformAccessRole;
  status: 'pending' | 'accepted' | 'cancelled' | 'expired';
  invitedBy?: string;
  inviteToken: string;
  expiresAt: string;
  acceptedAt?: string;
  acceptedBy?: string;
  createdAt: string;
}

export interface DashboardPreferences {
  executiveFilter: 'all' | 'ready' | 'delayed' | 'blocked' | 'attention';
  executiveSort: 'criticality' | 'go_live';
}

export interface ProjectWorkspacePreferences {
  focusedPhaseId: string | 'all';
  searchFilter: string;
  statusFilter: 'all' | 'pending' | 'in_progress' | 'blocked' | 'completed';
  priorityFilter: 'all' | 'low' | 'medium' | 'high' | 'critical';
  onlyOverdue: boolean;
}

export interface ClientAccount {
  id: string;
  organizationId: string;
  legacyCompanyId?: string;
  company: string;
  cnpj?: string;
  segment?: string;
  implantedSystem?: string;
  responsibleName?: string;
  phone?: string;
  email?: string;
  status: 'lead' | 'active' | 'on_hold' | 'inactive';
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface ProductModule {
  id: string;
  organizationId: string;
  productId: string;
  name: string;
  description?: string;
  moduleOrder: number;
  isRequired: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface ProductBacklogItem {
  id: string;
  organizationId: string;
  productId: string;
  productName?: string;
  clientId?: string;
  clientName?: string;
  projectId?: string;
  sourceTicketId?: string;
  title: string;
  description?: string;
  itemType: 'bug' | 'improvement' | 'feature' | 'technical_debt' | 'internal_project';
  origin: 'support' | 'implementation' | 'customer_success' | 'commercial' | 'directorship' | 'internal';
  status: 'backlog' | 'analysis' | 'refinement' | 'approved' | 'sprint' | 'development' | 'qa' | 'homologation' | 'production' | 'cancelled';
  impact: number;
  urgency: number;
  roi: number;
  estimateHours: number;
  priorityScore: number;
  responsibleUserId?: string;
  targetReleaseId?: string;
  metadata?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductRelease {
  id: string;
  organizationId: string;
  productId: string;
  productName?: string;
  version: string;
  title: string;
  description?: string;
  releaseDate?: string;
  status: 'planned' | 'in_progress' | 'released' | 'cancelled';
  releaseNotes?: string;
  communication?: string;
  trainingRequired: boolean;
  createdBy?: string;
  metadata?: Record<string, unknown>;
  backlogItems?: ProductBacklogItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductQualityCheck {
  id: string;
  organizationId: string;
  productId: string;
  productName?: string;
  backlogItemId: string;
  backlogTitle?: string;
  backlogStatus?: ProductBacklogItem['status'];
  releaseId?: string;
  releaseVersion?: string;
  stage: 'qa' | 'homologation';
  status: 'pending' | 'running' | 'passed' | 'failed' | 'blocked' | 'approved';
  testPlan?: string;
  evidenceUrl?: string;
  blockerReason?: string;
  testedBy?: string;
  testedByName?: string;
  homologatedBy?: string;
  homologatedByName?: string;
  startedAt?: string;
  completedAt?: string;
  clientApprovedAt?: string;
  metadata?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductQualitySnapshot {
  organizationId: string;
  generatedAt: string;
  summary: {
    backlogInQa: number;
    backlogInHomologation: number;
    pendingChecks: number;
    blockedChecks: number;
    failedChecks: number;
    passedChecks: number;
    approvedChecks: number;
    qualityScore: number | null;
  };
  checks: ProductQualityCheck[];
  backlogWithoutChecks: ProductBacklogItem[];
  riskRadar: Array<{
    title: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
  }>;
  actionPlan: Array<{
    title: string;
    ownerRole: string;
    deadline: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
  }>;
}

export interface ProductSprintItem {
  id: string;
  organizationId: string;
  sprintId: string;
  backlogItemId: string;
  backlogTitle?: string;
  backlogStatus?: ProductBacklogItem['status'];
  productId?: string;
  productName?: string;
  estimateHours?: number;
  estimatePoints: number;
  status: 'planned' | 'in_progress' | 'done' | 'removed';
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductSprint {
  id: string;
  organizationId: string;
  productId: string;
  productName?: string;
  name: string;
  goal?: string;
  startDate: string;
  endDate: string;
  capacityHours: number;
  velocityPoints: number;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  createdBy?: string;
  metadata?: Record<string, unknown>;
  items: ProductSprintItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductRoadmapItem {
  id: string;
  organizationId: string;
  productId: string;
  productName?: string;
  title: string;
  description?: string;
  horizon: 'quarterly' | 'semiannual' | 'annual';
  quarter?: string;
  year: number;
  status: 'planned' | 'in_progress' | 'delivered' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'critical';
  targetReleaseId?: string;
  targetReleaseVersion?: string;
  metadata?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductPlanningSnapshot {
  organizationId: string;
  generatedAt: string;
  summary: {
    activeSprints: number;
    capacityHours: number;
    committedHours: number;
    committedPoints: number;
    completedPoints: number;
    velocityPoints: number;
    burndownRemainingPoints: number;
    backlogReadyCount: number;
    roadmapQuarterly: number;
    roadmapSemiannual: number;
    roadmapAnnual: number;
  };
  sprints: ProductSprint[];
  roadmapItems: ProductRoadmapItem[];
  backlogReady: ProductBacklogItem[];
  riskRadar: Array<{
    title: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
  }>;
  actionPlan: Array<{
    title: string;
    ownerRole: string;
    deadline: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
  }>;
}

export interface SoftwareProduct {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  version?: string;
  description?: string;
  status: 'active' | 'inactive' | 'deprecated';
  technicalRequirements: string[];
  implementationChecklist: string[];
  trainingChecklist: string[];
  standardDocuments: string[];
  supportSlaHours: number;
  responsibleUserId?: string;
  metadata?: Record<string, unknown>;
  modules: ProductModule[];
  backlogItems?: ProductBacklogItem[];
  releases?: ProductRelease[];
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicket {
  id: string;
  organizationId: string;
  clientId?: string;
  clientName?: string;
  productId?: string;
  productName?: string;
  projectId?: string;
  requesterId?: string;
  requesterName?: string;
  assignedTo?: string;
  assignedToName?: string;
  title: string;
  description?: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'new' | 'triage' | 'in_progress' | 'waiting_customer' | 'waiting_development' | 'resolved' | 'closed' | 'reopened';
  slaDueAt?: string;
  firstResponseAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  recurrenceCount: number;
  satisfactionRating?: number;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface TicketInteraction {
  id: string;
  organizationId: string;
  ticketId: string;
  authorId?: string;
  authorName?: string;
  interactionType: 'comment' | 'internal_note' | 'status_change' | 'email' | 'call';
  content: string;
  isInternal: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface SupportEscalation {
  id: string;
  organizationId: string;
  ticketId: string;
  ticketTitle?: string;
  clientName?: string;
  productName?: string;
  priority?: SupportTicket['priority'];
  ticketStatus?: SupportTicket['status'];
  assignedToName?: string;
  escalationLevel: 'supervisor' | 'coordinator' | 'management';
  thresholdHours: number;
  escalatedToRole: string;
  reason: string;
  status: 'open' | 'acknowledged' | 'resolved';
  metadata: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
}

export interface SupportEscalationSnapshot {
  organizationId: string;
  generatedAt: string;
  summary: {
    openTickets: number;
    overdueSla: number;
    supervisorQueue: number;
    coordinatorQueue: number;
    managementQueue: number;
    newEscalations: number;
  };
  pendingTickets: Array<SupportTicket & {
    elapsedHours: number;
    nextEscalationLevel?: SupportEscalation['escalationLevel'];
    nextThresholdHours?: number;
  }>;
  escalations: SupportEscalation[];
}

export interface DevFireIncident {
  id: string;
  organizationId: string;
  ticketId: string;
  ticketTitle?: string;
  ticketStatus?: SupportTicket['status'];
  ticketPriority?: SupportTicket['priority'];
  clientId?: string;
  clientName?: string;
  productId?: string;
  productName?: string;
  severity: 'production_down' | 'data_loss' | 'security' | 'financial_blocker' | 'critical_degradation';
  status: 'declared' | 'war_room' | 'fixing' | 'monitoring' | 'resolved' | 'cancelled';
  impactSummary: string;
  mitigationPlan?: string;
  rootCause?: string;
  resolutionSummary?: string;
  commanderId?: string;
  commanderName?: string;
  developerOwnerId?: string;
  developerOwnerName?: string;
  declaredBy?: string;
  declaredByName?: string;
  declaredAt: string;
  mitigatedAt?: string;
  resolvedAt?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface DevFireSnapshot {
  organizationId: string;
  generatedAt: string;
  summary: {
    activeIncidents: number;
    warRooms: number;
    monitoring: number;
    resolvedToday: number;
    candidateTickets: number;
  };
  incidents: DevFireIncident[];
  candidateTickets: SupportTicket[];
  riskRadar: Array<{
    title: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
  }>;
  actionPlan: Array<{
    title: string;
    ownerRole: string;
    deadline: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
  }>;
}

export interface KnowledgeArticle {
  id: string;
  organizationId: string;
  clientId?: string;
  clientName?: string;
  productId?: string;
  productName?: string;
  projectId?: string;
  projectName?: string;
  ticketId?: string;
  title: string;
  summary: string;
  rootCause?: string;
  solution: string;
  procedureSteps: string[];
  category: string;
  status: 'draft' | 'review' | 'published' | 'archived';
  visibility: 'internal' | 'client' | 'public';
  createdBy?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerSuccessAction {
  id: string;
  organizationId: string;
  clientId?: string;
  clientName?: string;
  ownerId?: string;
  ownerName?: string;
  title: string;
  description?: string;
  actionType: 'follow_up' | 'training' | 'risk_review' | 'upsell' | 'renewal' | 'health_check';
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  dueDate?: string;
  completedAt?: string;
  healthSignal?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface Client360Snapshot {
  client: ClientAccount;
  products: Array<Pick<SoftwareProduct, 'id' | 'name' | 'code' | 'version' | 'status'>>;
  projects: Array<{
    id: string;
    name: string;
    status: string;
    progressPercentual: number;
    forecastDate?: string;
    currentPhaseName?: string;
    delayedTasks: number;
    blockedTasks: number;
  }>;
  support: {
    openTickets: SupportTicket[];
    resolvedTickets: SupportTicket[];
    overdueSla: number;
    criticalOpen: number;
  };
  trainings: TrainingSession[];
  documents: ProjectDocument[];
  customerSuccess: {
    healthScore: number;
    classification: 'saudavel' | 'atencao' | 'critico';
    actions: CustomerSuccessAction[];
    signals: string[];
  };
  knowledgeArticles: KnowledgeArticle[];
  timeline: Array<{
    id: string;
    type: 'project' | 'support' | 'training' | 'document' | 'cs' | 'knowledge';
    title: string;
    description?: string;
    occurredAt: string;
  }>;
}

export interface CustomerHealthClient {
  client: ClientAccount;
  healthScore: number;
  classification: 'saudavel' | 'atencao' | 'critico';
  churnRisk: number;
  churnRiskLevel: 'low' | 'medium' | 'high' | 'critical';
  upsellScore: number;
  crossSellScore: number;
  nps?: number;
  lastAccessAt?: string;
  monthlyActiveUsers?: number;
  contractValue?: number;
  openTickets: number;
  overdueSla: number;
  criticalTickets: number;
  delayedProjects: number;
  completedTrainings: number;
  openCsActions: number;
  signals: string[];
  recommendedActions: Array<{
    title: string;
    actionType: CustomerSuccessAction['actionType'];
    priority: 'low' | 'medium' | 'high' | 'critical';
    healthSignal: string;
  }>;
}

export interface CustomerHealthSnapshot {
  organizationId: string;
  generatedAt: string;
  summary: {
    activeClients: number;
    averageHealthScore: number | null;
    healthyClients: number;
    attentionClients: number;
    criticalClients: number;
    highChurnRisk: number;
    upsellOpportunities: number;
    crossSellOpportunities: number;
    openCsActions: number;
  };
  clients: CustomerHealthClient[];
  riskRadar: Array<{
    clientId: string;
    clientName: string;
    title: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
  }>;
  opportunityRadar: Array<{
    clientId: string;
    clientName: string;
    title: string;
    opportunityType: 'upsell' | 'cross_sell';
    score: number;
    description: string;
  }>;
  actionPlan: Array<{
    clientId: string;
    clientName: string;
    title: string;
    ownerRole: string;
    deadline: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
    actionType: CustomerSuccessAction['actionType'];
    healthSignal: string;
  }>;
}

export interface ExecutiveDailyReport {
  organizationId: string;
  generatedAt: string;
  schedule: string;
  channels: Array<'dashboard' | 'email' | 'whatsapp'>;
  recipients: string[];
  companyScore: number;
  sections: Array<{
    sector: 'Desenvolvimento' | 'QA' | 'Suporte' | 'Implantacao' | 'Customer Success' | 'PMO';
    score: number;
    status: 'saudavel' | 'atencao' | 'critico';
    summary: string;
    indicators: Array<{
      label: string;
      value: number | string;
      tone: 'neutral' | 'success' | 'warning' | 'danger';
    }>;
    bottlenecks: string[];
    priorities: string[];
  }>;
  riskRadar: Array<{
    title: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    ownerRole: string;
  }>;
  opportunityRadar: Array<{
    title: string;
    description: string;
    expectedImpact: string;
  }>;
  actionPlan: Array<{
    title: string;
    ownerRole: string;
    deadline: string;
    impact: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
  }>;
}

export interface PostSalesOperationsSnapshot {
  organizationId: string;
  generatedAt: string;
  canViewFinancial: boolean;
  summary: {
    monitoredClients: number;
    financialRiskClients: number;
    enterpriseTickets: number;
    overdueSla: number;
    upsellAlerts: number;
    mrr?: number | null;
  };
  healthClients: Array<{
    clientId: string;
    clientName: string;
    segment: 'B2C' | 'B2B PME' | 'B2B Enterprise' | string;
    usageIndex: number;
    lastAccessAt?: string | null;
    churnAlerts: string[];
    recurrenceStatus: 'adimplente' | 'inadimplente' | string;
    mrr?: number | null;
    openTickets: number;
    overdueSla: number;
  }>;
  supportQueue: Array<SupportTicket & {
    segment?: string;
    slaCountdown?: string | null;
    highValue?: boolean;
  }>;
  lifecycle: Array<{
    clientId: string;
    clientName: string;
    segment: string;
    renewalDate?: string | null;
    recurrenceStatus: 'adimplente' | 'inadimplente' | string;
    mrr?: number | null;
    openAudits: number;
    scheduledQbrs: number;
    upsellActions: number;
    storageUsagePercent?: number | null;
    userUsagePercent?: number | null;
    expansionAlerts: string[];
  }>;
  moduleHotspots: Array<{
    moduleName: string;
    ticketCount: number;
    backlogCount: number;
    affectedClients: number;
    criticalSignals: number;
    lastEventAt?: string | null;
  }>;
}

export interface IntegrationMonitor {
  id: string;
  organizationId: string;
  name: string;
  serviceType: 'api' | 'erp' | 'crm' | 'pdv' | 'wms' | 'whatsapp' | 'database' | 'external_service' | 'cloud';
  provider?: string;
  endpointUrl?: string;
  status: 'operational' | 'degraded' | 'down' | 'maintenance' | 'unknown';
  lastCheckAt?: string;
  lastSuccessAt?: string;
  responseTimeMs: number;
  uptimePercent: number;
  errorCount24h: number;
  syncLagMinutes: number;
  ownerUserId?: string;
  isActive: boolean;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationMonitorEvent {
  id: string;
  organizationId: string;
  monitorId: string;
  severity: 'info' | 'warning' | 'critical' | 'resolved';
  eventType: 'health_check' | 'sync_error' | 'latency' | 'downtime' | 'recovery' | 'manual';
  message: string;
  payload: Record<string, unknown>;
  occurredAt: string;
}

export interface NocSnapshot {
  organizationId: string;
  generatedAt: string;
  nocScore: number | null;
  summary: {
    totalMonitors: number;
    operational: number;
    degraded: number;
    down: number;
    maintenance: number;
    unknown: number;
    activeIncidents: number;
    criticalEvents24h: number;
    averageResponseTimeMs: number | null;
    averageUptimePercent: number | null;
    syncLagMinutes: number;
  };
  monitors: IntegrationMonitor[];
  events: IntegrationMonitorEvent[];
  riskRadar: Array<{
    title: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    ownerRole: string;
  }>;
  actionPlan: Array<{
    title: string;
    ownerRole: string;
    deadline: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
  }>;
}

export interface OperationalPlaybook {
  id: string;
  organizationId: string;
  name: string;
  sector: 'support' | 'implementation' | 'customer_success' | 'product' | 'noc' | 'pmo' | 'operations';
  triggerType: string;
  description?: string;
  conditions: Record<string, unknown>;
  actions: Array<Record<string, unknown>>;
  isActive: boolean;
  estimatedMinutesSaved: number;
  successRate: number;
  lastRunAt?: string;
  createdBy?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface OperationalPlaybookRun {
  id: string;
  organizationId: string;
  playbookId: string;
  playbookName?: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  triggerContext: Record<string, unknown>;
  actionsExecuted: Array<Record<string, unknown>>;
  resultSummary?: string;
  createdBy?: string;
  startedAt: string;
  completedAt?: string;
  createdAt: string;
}

export interface OperationalPlaybookSnapshot {
  organizationId: string;
  generatedAt: string;
  summary: {
    totalPlaybooks: number;
    activePlaybooks: number;
    recommendations: number;
    runsToday: number;
    estimatedHoursSavedMonth: number;
    averageSuccessRate: number;
  };
  signals: Array<{
    key: string;
    label: string;
    value: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
  }>;
  playbooks: OperationalPlaybook[];
  recommendations: Array<{
    playbookId: string;
    title: string;
    description: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    expectedImpact: string;
  }>;
  recentRuns: OperationalPlaybookRun[];
}

export interface MethodologyPhase {
  id: string;
  methodologyId: string;
  organizationId: string;
  name: string;
  description?: string;
  phaseOrder: number;
  guideSteps: string[];
  checklistTemplate: string[];
  trainingTemplate: Array<Record<string, unknown>>;
  createdAt: string;
}

export interface ImplementationMethodology {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
  isDefault: boolean;
  createdBy?: string;
  phases: MethodologyPhase[];
  createdAt: string;
  updatedAt: string;
}

export interface ImplementationTemplateTask {
  id: string;
  templateId: string;
  methodologyPhaseId?: string;
  organizationId: string;
  phaseName: string;
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  trainingPayload?: Record<string, unknown>;
  checklistPayload?: string[];
  estimatedHours: number;
  sequence: number;
  createdAt: string;
}

export interface ImplementationTemplate {
  id: string;
  organizationId: string;
  methodologyId?: string;
  name: string;
  category: string;
  description?: string;
  systemName?: string;
  isActive: boolean;
  createdBy?: string;
  tasks: ImplementationTemplateTask[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectPhaseInstance {
  id: string;
  organizationId: string;
  projectId: string;
  methodologyPhaseId?: string;
  name: string;
  description?: string;
  phaseOrder: number;
  status: 'pending' | 'in_progress' | 'completed' | 'blocked';
  progressPercentual: number;
  startDate?: string;
  targetDate?: string;
  completedAt?: string;
  clientApprovalStatus?: 'pending' | 'approved';
  clientApprovalVerified?: boolean;
  clientApprovedBy?: string;
  clientApprovedAt?: string;
  guideSteps: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectChecklistItem {
  id: string;
  organizationId: string;
  projectId: string;
  projectPhaseId?: string;
  title: string;
  description?: string;
  isRequired: boolean;
  isCompleted: boolean;
  completedAt?: string;
  completedBy?: string;
  createdAt: string;
}

export interface Appointment {
  id: string;
  organizationId: string;
  clientId?: string;
  projectId?: string;
  consultantId?: string;
  type: 'visita' | 'treinamento' | 'reuniao' | 'suporte';
  appointmentDate: string;
  appointmentTime: string;
  durationMinutes: number;
  observations?: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  conflictCount?: number;
  conflicts?: AppointmentConflict[];
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentConflict {
  appointmentId: string;
  appointmentDate: string;
  appointmentTime: string;
  durationMinutes: number;
  type: Appointment['type'];
  status: Appointment['status'];
}

export interface TrainingSession {
  id: string;
  organizationId: string;
  clientId?: string;
  projectId?: string;
  projectPhaseId?: string;
  consultantId?: string;
  moduleName: string;
  trainingDate: string;
  durationHours: number;
  participants: string[];
  materialUrl?: string;
  recordingUrl?: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface CorporateLearningPath {
  id: string;
  organizationId: string;
  productId?: string;
  productName?: string;
  name: string;
  description?: string;
  audience: 'internal' | 'client' | 'mixed';
  required: boolean;
  skillTags: string[];
  status: 'active' | 'inactive' | 'archived';
  createdBy?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface CorporateCertification {
  id: string;
  organizationId: string;
  learningPathId?: string;
  learningPathName?: string;
  name: string;
  description?: string;
  requiredScore: number;
  validityMonths: number;
  status: 'active' | 'inactive' | 'archived';
  createdBy?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface CorporateCertificationAward {
  id: string;
  organizationId: string;
  certificationId: string;
  certificationName?: string;
  userId?: string;
  userName?: string;
  clientId?: string;
  clientName?: string;
  status: 'enrolled' | 'in_progress' | 'certified' | 'expired' | 'revoked';
  score?: number;
  issuedAt?: string;
  expiresAt?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface CorporateSkillAssessment {
  id: string;
  organizationId: string;
  userId?: string;
  userName?: string;
  clientId?: string;
  clientName?: string;
  skillName: string;
  level: number;
  targetLevel: number;
  source: 'manual' | 'training' | 'certification' | 'assessment';
  metadata?: Record<string, unknown>;
  assessedAt: string;
  createdAt: string;
}

export interface CorporateUniversitySnapshot {
  organizationId: string;
  generatedAt: string;
  summary: {
    activePaths: number;
    activeCertifications: number;
    certifiedPeople: number;
    expiringSoon: number;
    skillGaps: number;
    completedTrainings90d: number;
  };
  learningPaths: CorporateLearningPath[];
  certifications: CorporateCertification[];
  awards: CorporateCertificationAward[];
  skills: CorporateSkillAssessment[];
  trainings: TrainingSession[];
  riskRadar: Array<{
    title: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
  }>;
  actionPlan: Array<{
    title: string;
    ownerRole: string;
    deadline: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
  }>;
}

export interface ProjectDocument {
  id: string;
  organizationId: string;
  clientId?: string;
  projectId?: string;
  projectPhaseId?: string;
  uploadedBy?: string;
  previousDocumentId?: string;
  replacedByDocumentId?: string;
  title: string;
  category: string;
  fileName: string;
  fileUrl: string;
  mimeType?: string;
  fileSize?: number;
  contentSha256?: string | null;
  isClientVisible: boolean;
  versionNumber: number;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  approvedAt?: string;
  clientApprovalStatus?: 'pending' | 'approved';
  clientApprovalVerified?: boolean;
  clientApprovedBy?: string;
  clientApprovedAt?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface DocumentAcceptanceEvent {
  id: string;
  eventType: 'client_accepted' | 'review_requested';
  reason: string | null;
  actorId: string;
  actorName?: string | null;
  snapshot: { title?: string; fileUrl?: string; contentSha256?: string | null; clientApprovalVerified?: boolean; clientApprovedAt?: string | null; note?: string };
  createdAt: string;
}

export interface QualityAudit {
  id: string;
  organizationId: string;
  title: string;
  scope?: string;
  auditType: 'internal' | 'external' | 'process' | 'client' | 'security';
  status: 'planned' | 'in_progress' | 'completed' | 'cancelled';
  scheduledDate?: string;
  completedAt?: string;
  auditorId?: string;
  auditorName?: string;
  score?: number;
  findingsSummary?: string;
  metadata?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QualityNonconformity {
  id: string;
  organizationId: string;
  auditId?: string;
  auditTitle?: string;
  clientId?: string;
  clientName?: string;
  projectId?: string;
  projectName?: string;
  productId?: string;
  productName?: string;
  sourceTicketId?: string;
  title: string;
  description?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'action_plan' | 'verified' | 'closed' | 'cancelled';
  category: string;
  detectedAt: string;
  rootCause?: string;
  containmentAction?: string;
  responsibleId?: string;
  responsibleName?: string;
  dueDate?: string;
  closedAt?: string;
  metadata?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QualityAction {
  id: string;
  organizationId: string;
  nonconformityId?: string;
  nonconformityTitle?: string;
  actionType: 'corrective' | 'preventive' | 'improvement';
  title: string;
  description?: string;
  status: 'open' | 'in_progress' | 'completed' | 'verified' | 'cancelled';
  ownerId?: string;
  ownerName?: string;
  dueDate?: string;
  completedAt?: string;
  verifiedAt?: string;
  effectivenessNotes?: string;
  metadata?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QualityGovernanceSnapshot {
  organizationId: string;
  generatedAt: string;
  summary: {
    openNonconformities: number;
    criticalNonconformities: number;
    overdueActions: number;
    auditsInProgress: number;
    completedAudits30d: number;
    effectivenessScore: number;
  };
  audits: QualityAudit[];
  nonconformities: QualityNonconformity[];
  actions: QualityAction[];
  riskRadar: Array<{
    title: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
  }>;
  actionPlan: Array<{
    title: string;
    ownerRole: string;
    deadline: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
  }>;
}

export interface ClientContract {
  id: string;
  organizationId: string;
  clientId?: string;
  clientName?: string;
  productId?: string;
  productName?: string;
  contractNumber: string;
  title: string;
  contractType: 'subscription' | 'implementation' | 'support' | 'customization' | 'service';
  status: 'draft' | 'active' | 'suspended' | 'expired' | 'cancelled';
  startDate: string;
  endDate: string;
  renewalNoticeDays: number;
  valueMonthly?: number | null;
  valueTotal?: number | null;
  recurrenceStatus?: 'adimplente' | 'inadimplente';
  renewalDate?: string;
  monthlyRecurringValue?: number | null;
  currency: string;
  adjustmentIndex?: string;
  adjustmentMonth?: number;
  financialVisibility: 'restricted' | 'admin_only' | 'management';
  responsibleId?: string;
  responsibleName?: string;
  metadata?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientContractAdditive {
  id: string;
  organizationId: string;
  contractId: string;
  contractTitle?: string;
  additiveNumber: string;
  title: string;
  additiveType: 'scope' | 'value' | 'term' | 'sla' | 'cancellation' | 'other';
  effectiveDate: string;
  valueDelta?: number | null;
  description?: string;
  metadata?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
}

export interface ContractManagementSnapshot {
  organizationId: string;
  generatedAt: string;
  canViewFinancial: boolean;
  summary: {
    activeContracts: number;
    expiringSoon: number;
    overdueRenewals: number;
    annualRecurringRevenue?: number | null;
    monthlyRecurringRevenue?: number | null;
    pendingAdditives: number;
  };
  contracts: ClientContract[];
  additives: ClientContractAdditive[];
  alerts: Array<{
    contractId: string;
    contractTitle: string;
    clientName?: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    title: string;
    description: string;
    dueDate?: string;
  }>;
}

export interface ContractInvoice {
  id: string;
  organizationId: string;
  contractId: string;
  contractTitle?: string;
  clientId?: string;
  clientName?: string;
  invoiceNumber: string;
  referenceMonth: string;
  dueDate: string;
  paidAt?: string | null;
  amount?: number | null;
  currency: string;
  status: 'draft' | 'open' | 'overdue' | 'paid' | 'cancelled';
  paymentMethod?: string;
  notes?: string;
  metadata?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContractBillingSnapshot {
  organizationId: string;
  generatedAt: string;
  canViewFinancial: boolean;
  summary: {
    openAmount?: number | null;
    overdueAmount?: number | null;
    paidThisMonth?: number | null;
    forecastNext30Days?: number | null;
    openInvoices: number;
    overdueInvoices: number;
    paidInvoices: number;
  };
  invoices: ContractInvoice[];
  alerts: Array<{
    invoiceId: string;
    invoiceNumber: string;
    contractTitle?: string;
    clientName?: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    title: string;
    description: string;
    dueDate: string;
  }>;
}

export interface ContractCollectionAction {
  id: string;
  organizationId: string;
  invoiceId: string;
  invoiceNumber?: string;
  invoiceAmount?: number | null;
  invoiceDueDate?: string;
  contractId: string;
  contractTitle?: string;
  clientId?: string;
  clientName?: string;
  actionType: 'reminder' | 'email' | 'phone' | 'negotiation' | 'suspension_notice' | 'legal_notice' | 'internal_note';
  channel: 'email' | 'phone' | 'whatsapp' | 'meeting' | 'portal' | 'internal';
  status: 'planned' | 'sent' | 'answered' | 'promised' | 'resolved' | 'cancelled';
  title: string;
  notes?: string;
  nextActionAt?: string;
  promisedPaymentDate?: string;
  assignedTo?: string;
  assignedName?: string;
  metadata?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContractCollectionSnapshot {
  organizationId: string;
  generatedAt: string;
  canViewFinancial: boolean;
  summary: {
    overdueInvoices: number;
    plannedActions: number;
    promisedPayments: number;
    resolvedThisMonth: number;
    overdueAmount?: number | null;
    promisedAmount?: number | null;
  };
  actions: ContractCollectionAction[];
  candidateInvoices: ContractInvoice[];
}

export interface RevenueForecastScenario {
  id: string;
  organizationId: string;
  name: string;
  scenarioType: 'conservative' | 'base' | 'aggressive';
  horizonMonths: number;
  collectionRate: number;
  churnRate: number;
  growthRate: number;
  notes?: string;
  metadata?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RevenueForecastSnapshot {
  organizationId: string;
  generatedAt: string;
  canViewFinancial: boolean;
  summary: {
    projectedRevenue?: number | null;
    openReceivables?: number | null;
    recurringBase?: number | null;
    atRiskRevenue?: number | null;
    activeContracts: number;
    scenarioCount: number;
  };
  buckets: Array<{
    month: string;
    label: string;
    invoiced?: number | null;
    recurring?: number | null;
    projected?: number | null;
  }>;
  scenarios: RevenueForecastScenario[];
}

export interface ContractCostAllocation {
  id: string;
  organizationId: string;
  contractId: string;
  contractTitle?: string;
  clientId?: string;
  clientName?: string;
  costType: 'service' | 'support' | 'infrastructure' | 'license' | 'commission' | 'tax' | 'other';
  title: string;
  amount?: number | null;
  currency: string;
  competenceMonth: string;
  recurrence: 'one_time' | 'monthly' | 'quarterly' | 'annual';
  notes?: string;
  metadata?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContractProfitabilitySnapshot {
  organizationId: string;
  generatedAt: string;
  canViewFinancial: boolean;
  summary: {
    totalRevenue?: number | null;
    totalCost?: number | null;
    grossMargin?: number | null;
    grossMarginPercent?: number | null;
    lowMarginContracts: number;
    contractsAnalyzed: number;
  };
  contracts: Array<{
    contractId: string;
    contractTitle: string;
    clientName?: string;
    revenue?: number | null;
    cost?: number | null;
    margin?: number | null;
    marginPercent?: number | null;
    status: 'healthy' | 'watch' | 'critical';
  }>;
  allocations: ContractCostAllocation[];
}

export interface FinancialApprovalRequest {
  id: string;
  organizationId: string;
  entityType: 'contract' | 'invoice' | 'collection' | 'cost' | 'forecast' | 'client';
  entityId?: string;
  requestType: 'discount' | 'write_off' | 'cost_exception' | 'renewal_exception' | 'payment_terms' | 'forecast_adjustment' | 'other';
  title: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  amount?: number | null;
  financialImpact?: number | null;
  justification?: string;
  decisionNotes?: string;
  requestedBy?: string;
  requestedByName?: string;
  approvedBy?: string;
  approvedByName?: string;
  decidedAt?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialApprovalsSnapshot {
  organizationId: string;
  generatedAt: string;
  canViewFinancial: boolean;
  summary: {
    pending: number;
    approvedThisMonth: number;
    rejectedThisMonth: number;
    criticalPending: number;
    pendingImpact?: number | null;
    approvedImpact?: number | null;
  };
  requests: FinancialApprovalRequest[];
}

export interface OperationalAutomationQueueItem {
  id: string;
  organizationId: string;
  automationType: 'support_kb_article' | 'release_notes' | 'daily_report' | 'action_plan' | 'churn_alert' | 'upsell_opportunity' | 'training_update';
  sourceEntityType?: string;
  sourceEntityId?: string;
  title: string;
  recommendation: string;
  status: 'suggested' | 'queued' | 'running' | 'done' | 'dismissed';
  priority: 'low' | 'medium' | 'high' | 'critical';
  ownerRole?: string;
  dueAt?: string;
  generatedPayload?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OperationalAutomationSnapshot {
  organizationId: string;
  generatedAt: string;
  summary: {
    suggested: number;
    queued: number;
    done: number;
    critical: number;
    estimatedMinutesSaved: number;
  };
  items: OperationalAutomationQueueItem[];
}

export interface ExecutiveControlTowerSnapshot {
  organizationId: string;
  generatedAt: string;
  metrics: {
    activeProjects: number;
    delayedProjects: number;
    projectsWithoutForecast: number;
    openTickets: number;
    overdueTickets: number;
    ticketsWithoutSla: number;
    openBacklog: number;
  };
}

export interface DocumentGovernanceSnapshot {
  organizationId: string;
  generatedAt: string;
  summary: {
    activeProjects: number;
    totalRequiredItems: number;
    completedItems: number;
    pendingItems: number;
    coveragePercent: number;
    pendingApprovals: number;
    pendingClientApprovals: number;
  };
  requiredCategories: Array<{
    key: string;
    label: string;
    description: string;
  }>;
  projects: Array<{
    projectId: string;
    projectName: string;
    clientId?: string;
    clientName?: string;
    status: string;
    forecastDate?: string;
    coveragePercent: number;
    completedCategories: string[];
    missingCategories: string[];
    pendingApprovals: number;
    pendingClientApprovals: number;
    documents: ProjectDocument[];
  }>;
  riskRadar: Array<{
    projectId: string;
    projectName: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    title: string;
    description: string;
  }>;
  actionPlan: Array<{
    title: string;
    ownerRole: string;
    deadline: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
  }>;
}

export interface TimeLogEntry {
  id: string;
  organizationId: string;
  clientId?: string;
  projectId?: string;
  projectPhaseId?: string;
  consultantId?: string;
  taskId?: string;
  activityType: 'implantacao' | 'treinamento' | 'suporte' | 'customizacao';
  workDate: string;
  hours: number;
  description?: string;
  billable: boolean;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TimeLogProjectSummary {
  projectId: string;
  projectName: string;
  forecastDate?: string;
  estimatedHours: number;
  actualHours: number;
  approvedHours: number;
  billableHours: number;
  varianceHours: number;
  remainingHours: number;
  utilizationPercent: number;
}

export interface TimeLogPhaseSummary {
  projectPhaseId: string;
  projectId: string;
  projectName: string;
  phaseName: string;
  phaseOrder: number;
  estimatedHours: number;
  actualHours: number;
  approvedHours: number;
  billableHours: number;
  varianceHours: number;
  remainingHours: number;
  utilizationPercent: number;
}

export interface TimeLogInsights {
  totalEstimatedHours: number;
  totalActualHours: number;
  totalApprovedHours: number;
  totalBillableHours: number;
  totalVarianceHours: number;
  totalRemainingHours: number;
  projects: TimeLogProjectSummary[];
  phases: TimeLogPhaseSummary[];
}

export interface ClientPortalComment {
  id: string;
  organizationId: string;
  projectId: string;
  authorId?: string;
  authorName?: string;
  authorRole: PlatformAccessRole;
  content: string;
  createdAt: string;
}

export interface ClientPortalSnapshot {
  projectId: string;
  projectName: string;
  clientName?: string;
  status: string;
  progressPercentual: number;
  forecastDate?: string;
  portalProfile?: 'internal_admin' | 'client_admin' | 'client_manager' | 'client_user';
  permissions: {
    canComment: boolean;
    canConfirmAppointments: boolean;
    canUploadDocuments: boolean;
    canApproveDocuments: boolean;
    canApprovePhase: boolean;
    canCompleteChecklist: boolean;
  };
  phases: Array<{
    id: string;
    name: string;
    status: ProjectPhaseInstance['status'];
    progressPercentual: number;
    targetDate?: string;
    completedAt?: string;
    clientApprovalStatus?: 'pending' | 'approved';
    clientApprovalVerified?: boolean;
    clientApprovedAt?: string;
  }>;
  appointments: Appointment[];
  trainings: TrainingSession[];
  pendingTasks: Array<Pick<Task, 'id' | 'title' | 'status' | 'dueDate'>>;
  documents: ProjectDocument[];
  checklist: ProjectChecklistItem[];
  comments: ClientPortalComment[];
}

export interface ClientPortalProjectSummary {
  projectId: string;
  projectName: string;
  clientName?: string;
  status: string;
  progressPercentual: number;
  forecastDate?: string;
  portalProfile?: 'internal_admin' | 'client_admin' | 'client_manager' | 'client_user';
  pendingTasks: number;
  visibleDocuments: number;
  scheduledTrainings: number;
}

export interface ClientPortalTicketSnapshot {
  ticket: SupportTicket;
  interactions: TicketInteraction[];
  portalProfile?: 'internal_admin' | 'client_admin' | 'client_manager' | 'client_user';
}

export interface ClientPortalAccessProfile {
  id: string;
  organizationId: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  clientId?: string;
  clientName?: string;
  profile: 'client_admin' | 'client_manager' | 'client_user';
  projectScope: 'client' | 'assigned_projects';
  projectIds: string[];
  isActive: boolean;
  metadata?: Record<string, unknown>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OperationalDashboardMetrics {
  fullAccess: boolean;
  activeProjects: number;
  delayedProjects: number;
  activeConsultants: number;
  scheduledTrainings: number;
  loggedHours: number;
  projectsNearGoLive: number;
  pendingChecklistItems: number;
  executiveProjects: Array<{
    projectId: string;
    projectName: string;
    projectStatus: string;
    progressPercentual: number;
    forecastDate?: string;
    currentPhaseId?: string;
    currentPhaseName?: string;
    currentPhaseStatus?: string;
    readyPhaseId?: string;
    readyPhaseName?: string;
    nextPhaseName?: string;
    delayedTasks: number;
    blockedTasks: number;
    pendingChecklistItems: number;
    scheduledTrainings: number;
    lastTimelineEvent?: string;
    lastTimelineAt?: string;
  }>;
  operationalIntelligence?: {
    generatedAt: string;
    companyScore: number;
    supportSummary: {
      openTickets: number;
      criticalTickets: number;
      overdueSlaTickets: number;
      recurringTickets: number;
      unassignedTickets: number;
    };
    sectorScores: Array<{
      sector: 'Implantacao' | 'Suporte' | 'Desenvolvimento' | 'QA' | 'Customer Success' | 'PMO';
      score: number;
      status: 'saudavel' | 'atencao' | 'critico';
      signal: string;
      focus: string;
    }>;
    riskRadar: Array<{
      id: string;
      severity: 'low' | 'medium' | 'high' | 'critical';
      title: string;
      description: string;
      source: string;
      ownerRole: string;
      dueInHours: number;
    }>;
    opportunityRadar: Array<{
      id: string;
      title: string;
      description: string;
      source: string;
      expectedImpact: string;
    }>;
    actionPlan: Array<{
      id: string;
      title: string;
      ownerRole: string;
      deadline: string;
      impact: string;
      priority: 'low' | 'medium' | 'high' | 'critical';
    }>;
    executiveBriefing: {
      schedule: string;
      channels: Array<'dashboard' | 'email' | 'whatsapp'>;
      summary: string;
    };
  };
}

export interface ProjectExecutionWorkspace {
  project: Pick<
    Project,
    | 'id'
    | 'name'
    | 'status'
    | 'progress'
    | 'systemName'
    | 'forecastDate'
    | 'clientId'
    | 'templateId'
    | 'methodologyId'
  >;
  phases: ProjectPhaseInstance[];
  checklist: ProjectChecklistItem[];
  trainings: TrainingSession[];
  comments: ProjectPhaseComment[];
  history: ProjectPhaseHistoryEntry[];
  tasks: Array<
    Pick<
      Task,
      | 'id'
      | 'title'
      | 'description'
      | 'status'
      | 'priority'
      | 'dueDate'
      | 'projectId'
      | 'phaseId'
      | 'taskOrder'
      | 'progress'
      | 'estimatedHours'
      | 'actualHours'
      | 'assigneeId'
    > & { assigneeName?: string | null }
  >;
}

export interface ProjectPhaseComment {
  id: string;
  organizationId: string;
  projectId: string;
  projectPhaseId?: string;
  authorId?: string;
  authorName?: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectPhaseHistoryEntry {
  id: string;
  organizationId: string;
  projectId: string;
  projectPhaseId?: string;
  userId?: string;
  userName?: string;
  action: string;
  description: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AuthenticatedUserPayload {
  id: string;
  email?: string;
  name?: string;
  role?: string;
  companyId?: string;
  organizationId?: string;
}

// RBAC Types
export type PermissionName = string; // 'clients:view'

export interface Permission {
  id: string;
  name: PermissionName;
  createdAt: string;
}

export interface Role {
  id: string;
  name: string; // 'super_admin', 'admin'
  tenantId?: string;
  createdAt: string;
}

export interface UserRole {
  userId: string;
  roleId: string;
}

export interface UserWithPermissions extends User {
  effectivePermissions: string[];
  tenantId?: string;
}

export interface AuthPayload extends AuthenticatedUserPayload {
  permissions: string[];
  tenantId?: string;
  tenantIds?: string[]; // for super_admin
}

export * from './radar';
import { EventType } from '../lib/EventBus';

export interface AutomationRule {
  id: string;
  company_id: string;
  name: string;
  event_type: EventType;
  conditions: Record<string, any>;
  actions: Record<string, any>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ImplementationPlaybook {
  id: string;
  organization_id: string;
  system_name: string;
  module: string;
  phases: Array<{
    name: string;
    tasks: Array<{
      title: string;
      description?: string;
      estimated_hours: number;
      priority?: 'low' | 'medium' | 'high';
    }>;
  }>;
  tasks: Array<{
    title: string;
    module: string;
    phase?: string;
    estimated_hours: number;
  }>;
  estimated_hours: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
