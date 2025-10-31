export interface Company {
  id: string;
  name: string;
  fantasyName: string;
  cnpj: string;
  email: string;
  phone: string;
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

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin_saas' | 'project_manager' | 'consultant' | 'trainee' | 'client_director';
  avatar?: string;
  companyId: string;
  permissions: string[];
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  companyId: string;
  status: 'planning' | 'in_progress' | 'review' | 'completed' | 'delayed' | 'cancelled';
  progress: number;
  startDate: string;
  endDate: string;
  budget: number;
  spent: number;
  manager: User;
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
  dueDate: string;
  projectId: string;
  phaseId?: string;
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
  description: string;
  type: 'video' | 'document' | 'quiz' | 'interactive';
  content: string;
  duration: number;
  companyId: string;
  projectId?: string;
  isRequired: boolean;
  order: number;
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
  userId: string;
  companyId: string;
  action: string;
  resource: string;
  resourceId: string;
  details: Record<string, any>;
  ipAddress: string;
  userAgent: string;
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
  type: 'task_assigned' | 'deadline_approaching' | 'risk_identified' | 'message_received' | 'system';
  title: string;
  message: string;
  isRead: boolean;
  actionUrl?: string;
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