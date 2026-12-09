import { assertApiDestination } from '../lib/apiDestination';
import type {
  Company,
  User,
  Project,
  ProjectExecutionWorkspace,
  ProductBacklogItem,
  ProductPlanningSnapshot,
  ProductQualityCheck,
  ProductQualitySnapshot,
  ProductRoadmapItem,
  ProductRelease,
  ProductSprint,
  ProductSprintItem,
  PostSalesOperationsSnapshot,
  Task,
  Risk,
  Message,
  TrainingModule,
  TrainingProgress,
  AuditLog,
  Feedback,
  Notification,
  Visit,
  VisitAttachment,
  Appointment,
  ProjectDocument,
  DocumentAcceptanceEvent,
  ClientAccount,
  Client360Snapshot,
  ClientPortalAccessProfile,
  ClientContract,
  ClientContractAdditive,
  ContractBillingSnapshot,
  ContractCollectionAction,
  ContractCollectionSnapshot,
  ContractCostAllocation,
  ContractProfitabilitySnapshot,
  ContractInvoice,
  ClientPortalProjectSummary,
  ClientPortalSnapshot,
  ClientPortalTicketSnapshot,
  ContractManagementSnapshot,
  CorporateCertification,
  CorporateCertificationAward,
  CorporateLearningPath,
  CorporateSkillAssessment,
  CorporateUniversitySnapshot,
  CustomerHealthSnapshot,
  CustomerSuccessAction,
  DevFireIncident,
  DevFireSnapshot,
  ExecutiveControlTowerSnapshot,
  ExecutiveDailyReport,
  FinancialApprovalRequest,
  FinancialApprovalsSnapshot,
  DashboardPreferences,
  DocumentGovernanceSnapshot,
  ImplementationMethodology,
  ImplementationTemplate,
  IntegrationMonitor,
  KnowledgeArticle,
  NocSnapshot,
  OrganizationInvitation,
  OperationalDashboardMetrics,
  OperationalAutomationQueueItem,
  OperationalAutomationSnapshot,
  OperationalPlaybook,
  OperationalPlaybookRun,
  OperationalPlaybookSnapshot,
  Organization,
  OrganizationMembershipSummary,
  PlatformAccessRole,
  ProjectPhaseInstance,
  ProjectWorkspacePreferences,
  QualityAction,
  QualityAudit,
  QualityGovernanceSnapshot,
  QualityNonconformity,
  RevenueForecastScenario,
  RevenueForecastSnapshot,
  SoftwareProduct,
  SupportEscalationSnapshot,
  SupportTicket,
  TicketInteraction,
  TenantAccessSnapshot,
  TimeLogEntry,
  TimeLogInsights,
  UserOrganization
} from '../types';
import {
  AUTH_TOKEN_STORAGE_KEY,
  AuthVerificationError,
  dispatchAuthExpired,
  isValidJwtFormat
} from '../lib/authSession';
import type { AppUserRole } from '../utils/userRoles';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: AppUserRole;
  companyId: string;
  organizationId?: string;
  avatar?: string;
  isActive?: boolean;
  lastLogin?: string;
}

const normalizeTaskStatus = (status: unknown): Task['status'] => {
  switch (status) {
    case 'todo':
      return 'pending';
    case 'in_progress':
      return 'in_progress';
    case 'in_review':
      return 'blocked';
    case 'done':
      return 'completed';
    case 'pending':
    case 'completed':
    case 'blocked':
      return status;
    default:
      return 'pending';
  }
};

const serializeTaskStatus = (status: Task['status'] | undefined): 'pending' | 'in_progress' | 'blocked' | 'completed' => {
  switch (status) {
    case 'pending':
      return 'pending';
    case 'in_progress':
      return 'in_progress';
    case 'completed':
      return 'completed';
    case 'blocked':
      return 'blocked';
    default:
      return 'pending';
  }
};

const normalizeTaskPriority = (priority: unknown): Task['priority'] => {
  switch (priority) {
    case 'urgent':
      return 'critical';
    case 'low':
    case 'medium':
    case 'high':
    case 'critical':
      return priority;
    default:
      return 'medium';
  }
};

const serializeTaskPriority = (priority: Task['priority'] | undefined): 'low' | 'medium' | 'high' | 'urgent' => {
  switch (priority) {
    case 'critical':
      return 'urgent';
    case 'low':
    case 'medium':
    case 'high':
      return priority;
    default:
      return 'medium';
  }
};

const mapApiUser = (data: any, fallbackRole: User['role']): User => ({
  id: data?.id ?? 'system',
  name: data?.name ?? 'Sistema',
  email: data?.email ?? 'sistema@local',
  role: data?.role ?? fallbackRole,
  avatar: data?.avatar,
  companyId: data?.companyId ?? data?.company_id ?? 'saas_company',
  permissions: data?.permissions ?? [],
  isActive: data?.isActive ?? data?.is_active ?? true,
  lastLogin: data?.lastLogin ?? data?.last_login,
  createdAt: data?.createdAt ?? data?.created_at ?? new Date().toISOString(),
  updatedAt: data?.updatedAt ?? data?.updated_at ?? new Date().toISOString()
});

const mapVisitFromApi = (data: any): Visit => ({
  id: data.id,
  title: data.title,
  description: data.description ?? '',
  companyId: data.companyId ?? data.company_id,
  organizationId: data.organizationId ?? data.organization_id ?? undefined,
  projectId: data.projectId ?? data.project_id ?? '',
  clientName: data.clientName ?? data.client_name ?? '',
  clientContact: data.clientContact ?? data.client_contact ?? '',
  address: data.address ?? '',
  scheduledDate: data.scheduledDate ?? data.scheduled_date,
  duration: data.duration ?? 60,
  status: data.status ?? 'scheduled',
  priority: data.priority ?? 'medium',
  assignedTo: data.assignedTo || data.assigned_to
    ? mapApiUser(
        data.assignedTo ?? {
          id: data.assigned_to,
          name: data.assigned_to_name,
          email: data.assigned_to_email,
          role: data.assigned_to_role ?? 'consultant'
        },
        'consultant'
      )
    : undefined,
  createdBy: mapApiUser(
    data.createdBy ?? {
      id: data.created_by,
      name: data.created_by_name,
      email: data.created_by_email,
      role: data.created_by_role ?? 'project_manager'
    },
    'project_manager'
  ),
  notes: data.notes ?? '',
  checklist: Array.isArray(data.checklist) ? data.checklist : [],
  attachments: Array.isArray(data.attachments) ? data.attachments : [],
  location: data.location ?? undefined,
  reminderSent: Boolean(data.reminderSent ?? data.reminder_sent),
  completedAt: data.completedAt ?? data.completed_at ?? undefined,
  cancelledAt: data.cancelledAt ?? data.cancelled_at ?? undefined,
  cancellationReason: data.cancellationReason ?? data.cancellation_reason ?? undefined,
  createdAt: data.createdAt ?? data.created_at ?? new Date().toISOString(),
  updatedAt: data.updatedAt ?? data.updated_at ?? new Date().toISOString(),
});

// PostgreSQL numeric columns are serialized as decimal strings by node-postgres.
// Reject malformed data instead of silently turning it into a value that could overwrite the record.
const taskHoursFromApi = (value: unknown): number => {
  if (value === null || value === undefined) return 0;
  if ((typeof value !== 'number' && typeof value !== 'string') || (typeof value === 'string' && !/^\d+(?:\.\d+)?$/.test(value.trim()))) throw new Error('Horas da tarefa inválidas na resposta');
  const hours = Number(value);
  if (!Number.isFinite(hours) || hours < 0) throw new Error('Horas da tarefa inválidas na resposta');
  return hours;
};

const mapTaskFromApi = (data: any): Task => ({
  id: data.id,
  title: data.title,
  description: data.description ?? '',
  status: normalizeTaskStatus(data.status),
  priority: normalizeTaskPriority(data.priority),
  assignee: mapApiUser(
    data.assignee ?? {
      id: data.assigneeId ?? data.assignee_id ?? '',
      name: data.assigneeName ?? data.assignee_name ?? 'Não atribuído',
      email: data.assignee_email
    },
    'consultant'
  ),
  reporter: mapApiUser(
    data.reporter ?? {
      id: data.reporterId ?? data.reporter_id ?? '',
      name: data.reporterName ?? data.reporter_name ?? 'Não informado',
      email: data.reporter_email
    },
    'project_manager'
  ),
  dueDate: data.dueDate ?? data.due_date ?? '',
  projectId: data.projectId ?? data.project_id ?? '',
  phaseId: data.phaseId ?? data.phase_id,
  taskOrder: data.taskOrder ?? data.task_order ?? 0,
  progress: data.progress ?? 0,
  tags: Array.isArray(data.tags) ? data.tags : [],
  comments: Array.isArray(data.comments) ? data.comments : [],
  attachments: Array.isArray(data.attachments) ? data.attachments : [],
  estimatedHours: taskHoursFromApi(data.estimatedHours ?? data.estimated_hours),
  actualHours: taskHoursFromApi(data.actualHours ?? data.actual_hours),
  createdAt: data.createdAt ?? data.created_at ?? new Date().toISOString(),
  updatedAt: data.updatedAt ?? data.updated_at ?? new Date().toISOString()
});

const serializeTaskToApi = (task: Partial<Task>) => ({
  title: task.title,
  description: task.description,
  status: task.status ? serializeTaskStatus(task.status) : undefined,
  priority: task.priority ? serializeTaskPriority(task.priority) : undefined,
  assigneeId: task.assignee?.id || undefined,
  reporterId: task.reporter?.id || undefined,
  dueDate: task.dueDate || undefined,
  projectId: task.projectId || undefined,
  phaseId: task.phaseId || undefined,
  taskOrder: task.taskOrder,
  progress: task.progress,
  estimatedHours: task.estimatedHours,
  actualHours: task.actualHours,
  tags: task.tags
});

const mapTrainingModuleFromApi = (data: any): TrainingModule => ({
  id: data.id,
  title: data.title,
  module: data.module ?? 'Comercial',
  description: data.description ?? '',
  type: data.type,
  content: data.content ?? '',
  duration: data.duration ?? 0,
  companyId: data.companyId ?? data.company_id ?? '',
  projectId: data.projectId ?? data.project_id ?? undefined,
  isRequired: data.isRequired ?? data.is_required ?? false,
  order: data.order ?? 0,
  responsibleUserId: data.responsibleUserId ?? data.responsible_user_id ?? undefined,
  participants: Array.isArray(data.participants) ? data.participants : [],
  startDate: data.startDate ?? data.start_date ?? undefined,
  startTime: data.startTime ?? data.start_time ?? undefined,
  createTask: data.createTask ?? data.create_task ?? false,
  createCalendarEvent: data.createCalendarEvent ?? data.create_calendar_event ?? false,
  createVisit: data.createVisit ?? data.create_visit ?? false,
  createdAt: data.createdAt ?? data.created_at ?? new Date().toISOString(),
  updatedAt: data.updatedAt ?? data.updated_at ?? new Date().toISOString()
});

const serializeTrainingModuleToApi = (module: Partial<TrainingModule>) => ({
  title: module.title,
  module: module.module,
  description: module.description,
  type: module.type,
  content: module.content,
  duration: module.duration,
  companyId: module.companyId,
  projectId: module.projectId || null,
  isRequired: module.isRequired,
  order: module.order,
  responsibleUserId: module.responsibleUserId || null,
  participants: module.participants ?? [],
  startDate: module.startDate || null,
  startTime: module.startTime || null,
  createTask: module.createTask ?? false,
  createCalendarEvent: module.createCalendarEvent ?? false,
  createVisit: module.createVisit ?? false
});

const DEFAULT_API_BASE_URL = '/api/v1';
const API_BASE_URL = ((import.meta as any).env?.VITE_API_BASE_URL || DEFAULT_API_BASE_URL)
  .replace(/\/+$/, '');

function readCollection<T>(result: unknown): T[] {
  if (result && typeof result === 'object' && 'success' in result && (result as { success: unknown }).success === false) {
    throw new Error('Não foi possível carregar a lista.');
  }
  const data = result && typeof result === 'object' && !Array.isArray(result) && 'data' in result
    ? (result as { data: unknown }).data : result;
  if (!Array.isArray(data)) throw new Error('Resposta de lista inválida.');
  return data as T[];
}

const apiFetch = async (input: string, init: RequestInit = {}) => {
  const rawToken = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || localStorage.getItem('authToken');
  const token = rawToken && isValidJwtFormat(rawToken) ? rawToken : null;
  const headers = new Headers(init.headers || {});

  // Prevent accidental double-prefixes like:
  //   /api/v1/v1/auth/me  (wrong)
  //   /api/v1/companies  (already prefixed)
  // This ensures the request always becomes: ${API_BASE_URL}/<path>
  let normalizedInput = input.trim();
  normalizedInput = normalizedInput.replace(/^\/api\/v1\//, '/');
  normalizedInput = normalizedInput.replace(/^\/api(?=\/)/, '');

  const url = normalizedInput.startsWith('/') ? `${API_BASE_URL}${normalizedInput}` : `${API_BASE_URL}/${normalizedInput}`;
  assertApiDestination(url, API_BASE_URL);
  const isAuthEndpoint = url.includes('/auth/');


  if (token && !isAuthEndpoint && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // The Workspace preview proxy may consume the standard Authorization header.
  // Forward it separately for same-origin API calls; Vite restores it upstream.
  if (API_BASE_URL.startsWith('/') && headers.has('Authorization')) {
    headers.set('X-ERP-Authorization', headers.get('Authorization')!);
  }

  const response = await fetch(url, { ...init, headers, redirect: 'error' });

  const currentToken = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || localStorage.getItem('authToken');
  if (token && token === currentToken && headers.get('Authorization') === `Bearer ${token}` && !isAuthEndpoint && response.status === 401) {
    dispatchAuthExpired();
  }

  return response;
};

export const api = {
  auth: {
    async login(email: string, password: string): Promise<{ user: AuthUser; token: string; organizationId: string }> {
      const response = await apiFetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Failed to login' }));
        throw new Error(error.error || 'Failed to login');
      }
      const result = await response.json();
      const payload = result.data || result;
      return payload;
    },

    async me(token: string): Promise<AuthUser> {
      const response = await apiFetch('/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new AuthVerificationError(response.status);
      const result = await response.json();
      const user = result?.data ?? result;
      if (result?.success === false || !user || typeof user.id !== 'string' || !user.id ||
          typeof user.name !== 'string' || typeof user.email !== 'string' ||
          typeof user.role !== 'string' || typeof user.organizationId !== 'string' || !user.organizationId ||
          user.isActive !== true) {
        throw new Error('Resposta de identidade inválida.');
      }
      return user;
    },

    async logout(token: string): Promise<void> {
      const response = await apiFetch('/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) {
        throw new Error('Failed to logout');
      }
    },

    async requestPasswordReset(email: string): Promise<{
      success: boolean;
      message: string;
      resetToken?: string;
      resetUrl?: string;
      expiresInMinutes?: number;
    }> {
      const response = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Failed to request password reset' }));
        throw new Error(error.error || 'Failed to request password reset');
      }
      return response.json();
    },

    async resetPassword(token: string, password: string, confirmPassword: string): Promise<{ success: boolean; message: string }> {
      const response = await apiFetch('/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password, confirmPassword })
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Failed to reset password' }));
        throw new Error(error.message || error.error || 'Failed to reset password');
      }
      return response.json();
    }
  },

  companies: {
    async getAll(): Promise<Company[]> {
      const response = await apiFetch('/api/companies');
      if (!response.ok) throw new Error('Failed to fetch companies');
      const result = await response.json();
      return readCollection<Company>(result);
    },

    async getById(id: string): Promise<Company | null> {
      const response = await apiFetch(`/api/companies/${id}`);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('Failed to fetch company');
      return response.json();
    },

    async create(company: Omit<Company, 'id' | 'createdAt' | 'updatedAt'>): Promise<Company> {
      const response = await apiFetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(company)
      });
      if (!response.ok) { const failure=await response.json().catch(()=>({})); throw new Error(failure.message || 'Falha ao criar empresa.'); }
      const result = await response.json();
      return result.data || result;
    },

    async update(id: string, company: Partial<Company>): Promise<Company> {
      const response = await apiFetch(`/api/companies/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(company)
      });
      if (!response.ok) throw new Error('Failed to update company');
      return response.json();
    },

    async delete(id: string): Promise<void> {
      const response = await apiFetch(`/api/companies/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete company');
    }
  },

  users: {
    async getAll(): Promise<User[]> {
      const response = await apiFetch('/api/users');
      if (!response.ok) throw new Error('Failed to fetch users');
      const result = await response.json();
      return readCollection<User>(result);
    },

    async getById(id: string): Promise<User | null> {
      const response = await apiFetch(`/api/users/${id}`);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('Failed to fetch user');
      return response.json();
    },

    async getByCompany(companyId: string): Promise<User[]> {
      const response = await apiFetch(`/api/users/company/${companyId}`);
      if (!response.ok) throw new Error('Failed to fetch users by company');
      return response.json();
    },

    async create(user: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
      const response = await apiFetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user)
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Failed to create user' }));
        const details = Array.isArray(error.details) ? error.details.join(', ') : error.details;
        throw new Error(details ? `${error.error}: ${details}` : (error.error || 'Failed to create user'));
      }
      return response.json();
    },

    async update(id: string, user: Partial<User>): Promise<User> {
      const response = await apiFetch(`/api/users/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user)
      });
      if (!response.ok) throw new Error('Failed to update user');
      return response.json();
    },

    async delete(id: string): Promise<void> {
      const response = await apiFetch(`/api/users/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete user');
    }
  },

  projects: {
    async getAll(): Promise<Project[]> {
      const response = await apiFetch('/api/projects');
      if (!response.ok) throw new Error('Failed to fetch projects');
      const result = await response.json();
      return readCollection<Project>(result);
    },

    async getById(id: string): Promise<Project | null> {
      const response = await apiFetch(`/api/projects/${id}`);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('Failed to fetch project');
      const result = await response.json();
      return result.data || result;
    },

    async create(project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Promise<Project> {
      const response = await apiFetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(project)
      });
      if (!response.ok) { const failure = await response.json().catch(() => ({})); throw new Error(failure.message || 'Falha ao criar projeto'); }
      const result = await response.json();
      return result.data || result;
    },

    async update(id: string, project: Partial<Project>): Promise<Project> {
      const response = await apiFetch(`/api/projects/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(project)
      });
      if (!response.ok) { const failure = await response.json().catch(() => ({})); throw new Error(failure.message || 'Falha ao atualizar projeto'); }
      const result = await response.json();
      return result.data || result;
    },

    async getMembers(projectId: string): Promise<Array<{id:string; name:string; email:string; role:string; assigned:boolean}>> {
      const response = await apiFetch(`/api/projects/${encodeURIComponent(projectId)}/members`);
      if (!response.ok) { const failure = await response.json().catch(() => ({})); throw new Error(failure.message || 'Falha ao consultar participantes'); }
      const result = await response.json(); return result.data;
    },
    async setMember(projectId: string, userId: string, assigned: boolean): Promise<void> {
      const response = await apiFetch(`/api/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(userId)}`, {method: assigned ? 'PUT' : 'DELETE'});
      if (!response.ok) { const failure = await response.json().catch(() => ({})); throw new Error(failure.message || 'Falha ao alterar participante'); }
    },

    async delete(id: string): Promise<void> {
      const response = await apiFetch(`/api/projects/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete project');
    }
  },

  tasks: {
    async getAll(): Promise<Task[]> {
      const response = await apiFetch('/api/tasks');
      if (!response.ok) throw new Error('Failed to fetch tasks');
      const result = await response.json();
      const tasks = readCollection<any>(result);
      return tasks.map(mapTaskFromApi);
    },

    async getById(id: string): Promise<Task | null> {
      const response = await apiFetch(`/api/tasks/${id}`);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('Failed to fetch task');
      const result = await response.json();
      return mapTaskFromApi(result.data || result);
    },

    async getByProject(projectId: string): Promise<Task[]> {
      const response = await apiFetch(`/api/tasks?projectId=${encodeURIComponent(projectId)}`);
      if (!response.ok) throw new Error('Failed to fetch project tasks');
      const result = await response.json();
      return (result.data || result).map(mapTaskFromApi);
    },

    async create(task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<Task> {
      const response = await apiFetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(serializeTaskToApi(task))
      });
      if (!response.ok) { const failure=await response.json().catch(()=>({})); throw new Error(failure.message || 'Falha ao criar tarefa'); }
      const result = await response.json();
      return mapTaskFromApi(result.data || result);
    },

    async update(id: string, task: Partial<Task>): Promise<Task> {
      const response = await apiFetch(`/api/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(serializeTaskToApi(task))
      });
      if (!response.ok) { const failure=await response.json().catch(()=>({})); throw new Error(failure.message || 'Falha ao atualizar tarefa'); }
      const result = await response.json();
      return mapTaskFromApi(result.data || result);
    },

    async delete(id: string): Promise<void> {
      const response = await apiFetch(`/api/tasks/${id}`, { method: 'DELETE' });
      if (!response.ok) { const failure=await response.json().catch(()=>({})); throw new Error(failure.message || 'Falha ao excluir tarefa'); }
    }
  },

  risks: {
    async getAll(): Promise<Risk[]> {
      const response = await apiFetch('/api/risks');
      if (!response.ok) throw new Error('Failed to fetch risks');
      const result = await response.json();
      return readCollection<Risk>(result);
    },

    async getById(id: string): Promise<Risk | null> {
      const response = await apiFetch(`/api/risks/${id}`);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('Failed to fetch risk');
      return response.json();
    },

    async create(risk: Omit<Risk, 'id' | 'createdAt' | 'updatedAt'>): Promise<Risk> {
      const response = await apiFetch('/api/risks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(risk)
      });
      if (!response.ok) throw new Error('Failed to create risk');
      return response.json();
    },

    async update(id: string, risk: Partial<Risk>): Promise<Risk> {
      const response = await apiFetch(`/api/risks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(risk)
      });
      if (!response.ok) throw new Error('Failed to update risk');
      return response.json();
    },

    async delete(id: string): Promise<void> {
      const response = await apiFetch(`/api/risks/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete risk');
    }
  },

  messages: {
    async getAll(): Promise<Message[]> {
      const response = await apiFetch('/api/messages');
      if (!response.ok) throw new Error('Failed to fetch messages');
      const result = await response.json();
      return readCollection<Message>(result);
    },

    async create(message: Omit<Message, 'id' | 'timestamp'>): Promise<Message> {
      const response = await apiFetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message)
      });
      if (!response.ok) throw new Error('Failed to create message');
      return response.json();
    }
  },

  trainingModules: {
    async getAll(): Promise<TrainingModule[]> {
      const response = await apiFetch('/api/training-modules');
      if (!response.ok) throw new Error('Failed to fetch training modules');
      const result = await response.json();
      const modules = readCollection<any>(result);
      return modules.map(mapTrainingModuleFromApi);
    },

    async create(module: Omit<TrainingModule, 'id' | 'createdAt' | 'updatedAt'>): Promise<TrainingModule> {
      const response = await apiFetch('/api/training-modules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(serializeTrainingModuleToApi(module))
      });
      if (!response.ok) { const failure = await response.json().catch(() => ({})); throw new Error(failure.message || 'Falha ao criar módulo.'); }
      const result = await response.json();
      return mapTrainingModuleFromApi(result.data || result);
    },

    async update(id: string, module: Partial<TrainingModule>): Promise<TrainingModule> {
      const response = await apiFetch(`/api/training-modules/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(serializeTrainingModuleToApi(module))
      });
      if (!response.ok) { const failure = await response.json().catch(() => ({})); throw new Error(failure.message || 'Falha ao atualizar módulo.'); }
      const result = await response.json();
      return mapTrainingModuleFromApi(result.data || result);
    },

    async delete(id: string): Promise<void> {
      const response = await apiFetch(`/api/training-modules/${id}`, { method: 'DELETE' });
      if (!response.ok) { const failure = await response.json().catch(() => ({})); throw new Error(failure.message || 'Não foi possível excluir o módulo.'); }
    }
  },

  notifications: {
    async getAll(): Promise<Notification[]> {
      const response = await apiFetch('/api/notifications');
      if (!response.ok) throw new Error('Failed to fetch notifications');
      const result = await response.json();
      return readCollection<Notification>(result);
    },

    async markAsRead(id: string): Promise<void> {
      const response = await apiFetch(`/api/notifications/${id}/read`, {
        method: 'PATCH'
      });
      if (!response.ok) throw new Error('Failed to mark notification as read');
    },

    async create(notification: Omit<Notification, 'id' | 'createdAt'>): Promise<Notification> {
      const response = await apiFetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(notification)
      });
      if (!response.ok) throw new Error('Failed to create notification');
      return response.json();
    },

    async delete(id: string): Promise<void> {
      const response = await apiFetch(`/api/notifications/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete notification');
    }
  },

  feedbacks: {
    async getAll(): Promise<Feedback[]> {
      const response = await apiFetch('/api/feedback');
      if (!response.ok) throw new Error('Failed to fetch feedback');
      const result = await response.json();
      return readCollection<Feedback>(result);
    },

    async create(feedback: Omit<Feedback, 'id' | 'createdAt' | 'updatedAt'>): Promise<Feedback> {
      const response = await apiFetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedback)
      });
      if (!response.ok) throw new Error('Failed to create feedback');
      return response.json();
    },

    async update(id: string, feedback: Partial<Feedback>): Promise<Feedback> {
      const response = await apiFetch(`/api/feedback/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedback)
      });
      if (!response.ok) throw new Error('Failed to update feedback');
      return response.json();
    },

    async delete(id: string): Promise<void> {
      const response = await apiFetch(`/api/feedback/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete feedback');
    }
  },

  auditLogs: {
    async getAll(): Promise<AuditLog[]> {
      const response = await apiFetch('/api/audit-logs');
      if (!response.ok) throw new Error('Não foi possível consultar auditoria.');
      const result = await response.json();
      const data = result?.data ?? result;
      if (!Array.isArray(data)) throw new Error('Resposta de auditoria inválida.');
      return data;
    },

    async getByCompany(companyId: string, limit: number = 100): Promise<AuditLog[]> {
      const response = await apiFetch(`/api/audit-logs/company/${companyId}?limit=${limit}`);
      if (!response.ok) throw new Error('Failed to fetch audit logs');
      return response.json();
    },

    async create(log: Omit<AuditLog, 'id' | 'timestamp'>): Promise<void> {
      const response = await apiFetch('/api/audit-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(log)
      });
      if (!response.ok) throw new Error('Failed to create audit log');
    }
  },

  visits: {
    async getAll(): Promise<Visit[]> {
      const response = await apiFetch('/api/visits');
      if (!response.ok) throw new Error('Failed to fetch visits');
      const result = await response.json();
      return readCollection<Visit>(result);
    },

    async getById(id: string): Promise<Visit | null> {
      const response = await apiFetch(`/api/visits/${id}`);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('Failed to fetch visit');
      return response.json();
    },

    async create(visit: Omit<Visit, 'id' | 'createdAt' | 'updatedAt'>): Promise<Visit> {
      const response = await apiFetch('/api/visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...visit, assignedTo: visit.assignedTo?.id || undefined })
      });
      if (!response.ok) {
        const failure = await response.json().catch(() => ({}));
        throw new Error(failure.message || failure.error || 'Falha ao criar visita.');
      }
      const result = await response.json();
      const data = result.data || result;
      return { ...visit, id: data.id, organizationId: data.organization_id ?? data.organizationId,
        scheduledDate: data.scheduled_date ?? data.scheduledDate ?? visit.scheduledDate,
        status: data.status ?? visit.status, createdAt: data.created_at ?? data.createdAt, updatedAt: data.updated_at ?? data.updatedAt };
    },

    async update(id: string, visit: Partial<Visit>): Promise<Visit> {
      const response = await apiFetch(`/api/visits/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(visit)
      });
      if (!response.ok) throw new Error('Failed to update visit');
      return response.json();
    },

    async delete(id: string): Promise<void> {
      const response = await apiFetch(`/api/visits/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete visit');
    },

    async uploadAttachments(visitId: string, files: File[]): Promise<VisitAttachment[]> {
      const formData = new FormData();
      files.forEach(file => formData.append('files', file));

      const response = await apiFetch(`/api/visits/${visitId}/attachments`, {
        method: 'POST',
        body: formData
      });
      if (!response.ok) throw new Error('Failed to upload attachments');
      const result = await response.json();
      return result.attachments;
    },

    async deleteAttachment(visitId: string, attachmentId: string): Promise<void> {
      const response = await apiFetch(`/api/visits/${visitId}/attachments/${attachmentId}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete attachment');
    }
  },

  visitReports: {
    async getTemplates() {
      const response = await apiFetch('/api/visits/reports/templates');
      if (!response.ok) throw new Error('Failed to fetch report templates');
      return response.json();
    },

    async preview(config: any) {
      const response = await apiFetch('/api/visits/reports/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (!response.ok) throw new Error('Failed to preview report');
      return response.json();
    },

    async generate(config: any): Promise<Blob> {
      const response = await apiFetch('/api/visits/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (!response.ok) throw new Error('Failed to generate report');
      return response.blob();
    },

    async schedule(payload: { config: any; schedule: 'daily' | 'weekly' | 'monthly'; email?: string }) {
      const response = await apiFetch('/api/visits/reports/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to schedule report');
      return response.json();
    },

    async listSchedules() {
      const response = await apiFetch('/api/visits/reports/schedule');
      if (!response.ok) throw new Error('Failed to fetch scheduled reports');
      return response.json();
    },

    async deleteSchedule(id: string) {
      const response = await apiFetch(`/api/visits/reports/schedule/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete scheduled report');
      return response.json();
    }
  },

  platform: {
    async provisionOrganization(payload: {
      name: string;
      slug?: string;
      legalName?: string;
      cnpj?: string;
      email?: string;
      phone?: string;
      website?: string;
      plan?: Organization['plan'];
      settings?: Record<string, unknown>;
      ownerUserId?: string;
      ownerRole?: PlatformAccessRole;
    }): Promise<Organization> {
      const response = await apiFetch('/api/platform/organizations/provision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to provision organization');
      return response.json();
    },

    async getOrganization(id: string): Promise<Organization> {
      const response = await apiFetch(`/api/platform/organizations/${id}`);
      if (!response.ok) throw new Error('Failed to fetch organization');
      return response.json();
    },

    async getDashboardMetrics(organizationId: string): Promise<OperationalDashboardMetrics> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/dashboard`);
      if (!response.ok) throw new Error('Indicadores indisponíveis.');
      return response.json();
    },

    async getExecutiveControlTower(organizationId: string): Promise<ExecutiveControlTowerSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/executive-control-tower`);
      if (!response.ok) throw new Error('Failed to fetch executive control tower');
      return response.json();
    },

    async getExecutiveDailyReport(organizationId: string): Promise<ExecutiveDailyReport> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/executive-daily-report`);
      if (!response.ok) throw new Error('Failed to fetch executive daily report');
      return response.json();
    },

    async getNocSnapshot(organizationId: string): Promise<NocSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/noc`);
      if (!response.ok) throw new Error('Failed to fetch NOC snapshot');
      return response.json();
    },

    async createIntegrationMonitor(
      organizationId: string,
      payload: Partial<Pick<IntegrationMonitor, 'name' | 'serviceType' | 'provider' | 'endpointUrl' | 'status'>>
    ): Promise<IntegrationMonitor> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/noc/monitors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Failed to create integration monitor');
      return response.json();
    },

    async updateIntegrationMonitor(
      monitorId: string,
      payload: Partial<Pick<IntegrationMonitor, 'name' | 'serviceType' | 'provider' | 'endpointUrl' | 'status' | 'responseTimeMs' | 'uptimePercent' | 'errorCount24h' | 'syncLagMinutes' | 'isActive'>>
    ): Promise<IntegrationMonitor> {
      const response = await apiFetch(`/api/platform/noc/monitors/${monitorId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Failed to update integration monitor');
      return response.json();
    },

    async runIntegrationMonitorCheck(
      monitorId: string,
      payload: Partial<Pick<IntegrationMonitor, 'status' | 'responseTimeMs' | 'uptimePercent' | 'errorCount24h' | 'syncLagMinutes'>> = {}
    ): Promise<IntegrationMonitor> {
      const response = await apiFetch(`/api/platform/noc/monitors/${monitorId}/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Failed to run integration monitor check');
      return response.json();
    },

    async getOperationalPlaybooks(organizationId: string): Promise<OperationalPlaybookSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/operational-playbooks`);
      if (!response.ok) throw new Error('Failed to fetch operational playbooks');
      return response.json();
    },

    async getOperationalAutomationQueue(organizationId: string): Promise<OperationalAutomationSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/automation-queue`);
      if (!response.ok) throw new Error('Failed to fetch automation queue');
      return response.json();
    },

    async generateOperationalAutomationQueue(organizationId: string): Promise<OperationalAutomationSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/automation-queue/generate`, {
        method: 'POST'
      });
      if (!response.ok) throw new Error('Failed to generate automation queue');
      return response.json();
    },

    async updateOperationalAutomationQueueItem(itemId: string, status: OperationalAutomationQueueItem['status']): Promise<OperationalAutomationQueueItem> {
      const response = await apiFetch(`/api/platform/automation-queue/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (!response.ok) throw new Error('Failed to update automation queue item');
      return response.json();
    },

    async updateOperationalPlaybook(
      playbookId: string,
      payload: Partial<Pick<OperationalPlaybook, 'isActive' | 'estimatedMinutesSaved' | 'successRate'>>
    ): Promise<OperationalPlaybook> {
      const response = await apiFetch(`/api/platform/operational-playbooks/${playbookId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Failed to update operational playbook');
      return response.json();
    },

    async runOperationalPlaybook(
      playbookId: string,
      triggerContext: Record<string, unknown> = {}
    ): Promise<OperationalPlaybookRun> {
      const response = await apiFetch(`/api/platform/operational-playbooks/${playbookId}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ triggerContext }),
      });
      if (!response.ok) throw new Error('Failed to run operational playbook');
      return response.json();
    },


    async getTenantAccess(organizationId: string): Promise<TenantAccessSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/access`);
      if (!response.ok) throw new Error('Failed to fetch tenant access');
      return response.json();
    },

    async getMyOrganizations(): Promise<UserOrganization[]> {
      const response = await apiFetch('/api/platform/organizations');
      if (!response.ok) throw new Error('Failed to fetch user organizations');
      return response.json();
    },

    async getNotifications(organizationId: string, limit = 20): Promise<Notification[]> {
      const response = await apiFetch(
        `/api/platform/organizations/${organizationId}/notifications?limit=${encodeURIComponent(String(limit))}`
      );
      if (!response.ok) throw new Error('Failed to fetch platform notifications');
      return response.json();
    },

    async getOlderNotifications(organizationId: string, before: string): Promise<Notification[]> {
      const response = await apiFetch(`/api/platform/organizations/${encodeURIComponent(organizationId)}/notifications/older?before=${encodeURIComponent(before)}`);
      if (!response.ok) throw new Error('Failed to fetch older notifications');
      return response.json();
    },

    async markNotificationAsRead(organizationId: string, notificationId: string): Promise<Notification> {
      const response = await apiFetch(
        `/api/platform/organizations/${organizationId}/notifications/${notificationId}/read`,
        {
          method: 'PATCH'
        }
      );
      if (!response.ok) throw new Error('Failed to mark notification as read');
      return response.json();
    },

    async markAllNotificationsAsRead(organizationId: string): Promise<{ updated: number }> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/notifications/read-all`, {
        method: 'PATCH'
      });
      if (!response.ok) throw new Error('Failed to mark all notifications as read');
      return response.json();
    },

    async setActiveOrganization(organizationId: string): Promise<UserOrganization> {
      const response = await apiFetch('/api/platform/organizations/active', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId })
      });
      if (!response.ok) throw new Error('Failed to switch active organization');
      return response.json();
    },

    async getOrganizationMemberships(organizationId: string): Promise<OrganizationMembershipSummary[]> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/memberships`);
      if (!response.ok) throw new Error('Failed to fetch organization memberships');
      return response.json();
    },

    async createOrganizationMembership(
      organizationId: string,
      payload: { email: string; role: OrganizationMembershipSummary['role'] }
    ): Promise<OrganizationMembershipSummary> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/memberships`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create organization membership');
      return response.json();
    },

    async getOrganizationInvitations(organizationId: string): Promise<OrganizationInvitation[]> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/invitations`);
      if (!response.ok) throw new Error('Failed to fetch organization invitations');
      return response.json();
    },

    async createOrganizationInvitation(
      organizationId: string,
      payload: { email: string; role: OrganizationMembershipSummary['role'] }
    ): Promise<OrganizationInvitation> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/invitations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create organization invitation');
      return response.json();
    },

    async getVisits(organizationId: string): Promise<Visit[]> {
      const response = await apiFetch(`/api/platform/visits?organizationId=${encodeURIComponent(organizationId)}`);
      if (!response.ok) throw new Error('Failed to fetch platform visits');
      const rows = await response.json();
      return Array.isArray(rows) ? rows.map(mapVisitFromApi) : [];
    },

    async createVisit(payload: {
      organizationId: string;
      clientId?: string;
      projectId?: string;
      assignedToId?: string;
      title: string;
      description?: string;
      clientName: string;
      clientContact?: string;
      address: string;
      scheduledDate: string;
      duration?: number;
      status?: Visit['status'];
      priority?: Visit['priority'];
      notes?: string;
    }): Promise<Visit> {
      const response = await apiFetch('/api/platform/visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create platform visit');
      return mapVisitFromApi(await response.json());
    },

    async updateVisit(
      visitId: string,
      payload: Partial<{
        title: string;
        description: string;
        clientName: string;
        clientContact: string;
        address: string;
        scheduledDate: string;
        duration: number;
        status: Visit['status'];
        priority: Visit['priority'];
        assignedToId: string | null;
        notes: string;
        cancellationReason: string | null;
      }>
    ): Promise<Visit> {
      const response = await apiFetch(`/api/platform/visits/${visitId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to update platform visit');
      return mapVisitFromApi(await response.json());
    },

    async deleteVisit(visitId: string): Promise<void> {
      let response: Response;
      try {
        response = await apiFetch(`/api/platform/visits/${visitId}`, { method: 'DELETE' });
      } catch {
        throw new Error('Não foi possível confirmar a exclusão. Recarregue a agenda antes de tentar novamente.');
      }
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        if (result?.code === 'VISIT_HISTORY_PRESERVED') throw new Error('Esta visita possui histórico, comentários ou anexos e não pode ser excluída.');
        throw new Error('Não foi possível confirmar a exclusão. Recarregue a agenda antes de tentar novamente.');
      }
    },

    async getDocuments(organizationId: string): Promise<ProjectDocument[]> {
      const response = await apiFetch(`/api/platform/documents?organizationId=${encodeURIComponent(organizationId)}`);
      if (!response.ok) throw new Error('Failed to fetch platform documents');
      return response.json();
    },

    async getDocumentGovernance(organizationId: string): Promise<DocumentGovernanceSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/document-governance`);
      if (!response.ok) throw new Error('Failed to fetch document governance');
      return response.json();
    },

    async createDocument(payload: Omit<ProjectDocument, 'id' | 'createdAt' | 'uploadedBy'>): Promise<ProjectDocument> {
      const response = await apiFetch('/api/platform/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create platform document');
      return response.json();
    },

    async downloadLocalDocument(documentId: string, filename: string): Promise<void> {
      const response = await apiFetch(`/api/platform/documents/${documentId}/download`);
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || 'Nao foi possivel baixar o arquivo'); }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename || 'documento';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },

    async uploadDocument(payload: {
      organizationId: string;
      file: File;
      clientId?: string;
      projectId?: string;
      projectPhaseId?: string;
      previousDocumentId?: string;
      title?: string;
      category?: string;
      isClientVisible?: boolean;
    }): Promise<ProjectDocument> {
      const formData = new FormData();
      formData.append('organizationId', payload.organizationId);
      formData.append('file', payload.file);
      if (payload.clientId) formData.append('clientId', payload.clientId);
      if (payload.projectId) formData.append('projectId', payload.projectId);
      if (payload.projectPhaseId) formData.append('projectPhaseId', payload.projectPhaseId);
      if (payload.previousDocumentId) formData.append('previousDocumentId', payload.previousDocumentId);
      if (payload.title) formData.append('title', payload.title);
      if (payload.category) formData.append('category', payload.category);
      formData.append('isClientVisible', String(Boolean(payload.isClientVisible)));

      const response = await apiFetch('/api/platform/documents/upload', {
        method: 'POST',
        body: formData
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel enviar o arquivo'); }
      return response.json();
    },

    async getDocumentAcceptanceHistory(documentId: string): Promise<DocumentAcceptanceEvent[]> {
      const response = await apiFetch(`/api/platform/documents/${documentId}/acceptance-history`);
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || 'Nao foi possivel consultar historico'); }
      return response.json();
    },

    async requestDocumentReview(documentId: string, reason: string): Promise<void> {
      const response = await apiFetch(`/api/platform/documents/${documentId}/request-review`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({reason}) });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || 'Nao foi possivel solicitar revisao'); }
    },

    async updateDocumentApproval(
      documentId: string,
      approvalStatus: ProjectDocument['approvalStatus']
    ): Promise<ProjectDocument> {
      const response = await apiFetch(`/api/platform/documents/${documentId}/approval`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvalStatus })
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel alterar o documento'); }
      return response.json();
    },

    async updateDocument(
      documentId: string,
      payload: Partial<{
        title: string;
        category: string;
        fileName: string;
        fileUrl: string;
        mimeType?: string;
        fileSize?: number;
        isClientVisible: boolean;
        metadata: Record<string, unknown>;
        projectPhaseId?: string | null;
      }>
    ): Promise<ProjectDocument> {
      const response = await apiFetch(`/api/platform/documents/${documentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel alterar o documento'); }
      return response.json();
    },

    async deleteDocument(documentId: string): Promise<void> {
      const response = await apiFetch(`/api/platform/documents/${documentId}`, {
        method: 'DELETE'
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel alterar o documento'); }
    },

    async updateOrganizationMembership(
      organizationId: string,
      membershipId: string,
      payload: { role: OrganizationMembershipSummary['role'] }
    ): Promise<OrganizationMembershipSummary> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/memberships/${membershipId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to update organization membership');
      return response.json();
    },

    async getDashboardPreferences(organizationId: string): Promise<DashboardPreferences> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/dashboard-preferences`);
      if (!response.ok) throw new Error('Failed to fetch dashboard preferences');
      return response.json();
    },

    async saveDashboardPreferences(organizationId: string, payload: DashboardPreferences): Promise<DashboardPreferences> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/dashboard-preferences`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to save dashboard preferences');
      return response.json();
    },

    async getProjectWorkspacePreferences(
      organizationId: string,
      projectId: string
    ): Promise<ProjectWorkspacePreferences> {
      const response = await apiFetch(
        `/api/platform/organizations/${organizationId}/projects/${projectId}/workspace-preferences`
      );
      if (!response.ok) throw new Error('Failed to fetch project workspace preferences');
      return response.json();
    },

    async saveProjectWorkspacePreferences(
      organizationId: string,
      projectId: string,
      payload: ProjectWorkspacePreferences
    ): Promise<ProjectWorkspacePreferences> {
      const response = await apiFetch(
        `/api/platform/organizations/${organizationId}/projects/${projectId}/workspace-preferences`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );
      if (!response.ok) throw new Error('Failed to save project workspace preferences');
      return response.json();
    },

    async getClients(organizationId: string): Promise<ClientAccount[]> {
      const response = await apiFetch(`/api/platform/clients?organizationId=${encodeURIComponent(organizationId)}`);
      if (!response.ok) throw new Error('Failed to fetch clients');
      return response.json();
    },

    async createClient(payload: Omit<ClientAccount, 'id' | 'createdAt' | 'updatedAt'>): Promise<ClientAccount> {
      const response = await apiFetch('/api/platform/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create client');
      return response.json();
    },

    async linkClientCompany(clientId: string, companyId: string): Promise<{clientId: string; companyId: string; alreadyLinked: boolean}> {
      const response = await apiFetch(`/api/platform/clients/${clientId}/company-link`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({companyId})
      });
      if (!response.ok) { const failure=await response.json().catch(()=>({})); throw new Error(failure.message || failure.error || 'Falha ao vincular empresa.'); }
      return response.json();
    },

    async getMethodologies(organizationId: string): Promise<ImplementationMethodology[]> {
      const response = await apiFetch(`/api/platform/methodologies?organizationId=${encodeURIComponent(organizationId)}`);
      if (!response.ok) throw new Error('Failed to fetch methodologies');
      return response.json();
    },

    async createMethodology(payload: {
      organizationId: string;
      name: string;
      description?: string;
      isDefault?: boolean;
      createdBy?: string;
      phases: Array<{
        name: string;
        description?: string;
        phaseOrder: number;
        guideSteps?: string[];
        checklistTemplate?: string[];
        trainingTemplate?: Array<Record<string, unknown>>;
      }>;
    }): Promise<ImplementationMethodology> {
      const response = await apiFetch('/api/platform/methodologies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create methodology');
      return response.json();
    },

    async getTemplates(organizationId: string): Promise<ImplementationTemplate[]> {
      const response = await apiFetch(`/api/platform/templates?organizationId=${encodeURIComponent(organizationId)}`);
      if (!response.ok) throw new Error('Failed to fetch templates');
      return response.json();
    },

    async createTemplate(payload: {
      organizationId: string;
      methodologyId?: string;
      name: string;
      category: string;
      description?: string;
      systemName?: string;
      isActive?: boolean;
      createdBy?: string;
      tasks: Array<{
        methodologyPhaseId?: string;
        phaseName: string;
        title: string;
        description?: string;
        priority?: 'low' | 'medium' | 'high' | 'critical';
        trainingPayload?: Record<string, unknown>;
        checklistPayload?: string[];
        estimatedHours?: number;
        sequence?: number;
      }>;
    }): Promise<ImplementationTemplate> {
      const response = await apiFetch('/api/platform/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel criar o template'); }
      return response.json();
    },

    async getProducts(organizationId: string): Promise<SoftwareProduct[]> {
      const response = await apiFetch(`/api/platform/products?organizationId=${encodeURIComponent(organizationId)}`);
      if (!response.ok) throw new Error('Failed to fetch products');
      return response.json();
    },

    async createProduct(payload: {
      organizationId: string;
      name: string;
      code?: string;
      version?: string;
      description?: string;
      status?: SoftwareProduct['status'];
      technicalRequirements?: string[];
      implementationChecklist?: string[];
      trainingChecklist?: string[];
      standardDocuments?: string[];
      supportSlaHours?: number;
      responsibleUserId?: string;
      metadata?: Record<string, unknown>;
    }): Promise<SoftwareProduct> {
      const response = await apiFetch('/api/platform/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create product');
      return response.json();
    },

    async addProductModule(productId: string, payload: {
      name: string;
      description?: string;
      moduleOrder?: number;
      isRequired?: boolean;
      metadata?: Record<string, unknown>;
    }): Promise<SoftwareProduct['modules'][number]> {
      const response = await apiFetch(`/api/platform/products/${productId}/modules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create product module');
      return response.json();
    },

    async createProductBacklogItem(productId: string, payload: {
      clientId?: string;
      projectId?: string;
      sourceTicketId?: string;
      title: string;
      description?: string;
      itemType?: ProductBacklogItem['itemType'];
      origin?: ProductBacklogItem['origin'];
      status?: ProductBacklogItem['status'];
      impact?: number;
      urgency?: number;
      roi?: number;
      estimateHours?: number;
      responsibleUserId?: string;
      targetReleaseId?: string;
      metadata?: Record<string, unknown>;
    }): Promise<ProductBacklogItem> {
      const response = await apiFetch(`/api/platform/products/${productId}/backlog`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {const failure=await response.json().catch(()=>({})); throw new Error(failure.message || 'Não foi possível registrar o item.');}
      return response.json();
    },

    async updateProductBacklogItem(
      backlogItemId: string,
      payload: Partial<{
        title: string;
        description: string;
        itemType: ProductBacklogItem['itemType'];
        origin: ProductBacklogItem['origin'];
        status: ProductBacklogItem['status'];
        impact: number;
        urgency: number;
        roi: number;
        estimateHours: number;
        responsibleUserId: string;
        targetReleaseId: string;
        metadata: Record<string, unknown>;
      }>
    ): Promise<ProductBacklogItem> {
      const response = await apiFetch(`/api/platform/product-backlog/${backlogItemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {const failure=await response.json().catch(()=>({})); throw new Error(failure.message || failure.error || 'Não foi possível atualizar o item.');}
      return response.json();
    },

    async createProductRelease(productId: string, payload: {
      version: string;
      title: string;
      description?: string;
      releaseDate?: string;
      status?: ProductRelease['status'];
      releaseNotes?: string;
      communication?: string;
      trainingRequired?: boolean;
      backlogItemIds?: string[];
      metadata?: Record<string, unknown>;
    }): Promise<ProductRelease> {
      const response = await apiFetch(`/api/platform/products/${productId}/releases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create product release');
      return response.json();
    },

    async getProductQuality(organizationId: string): Promise<ProductQualitySnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/product-quality`);
      if (!response.ok) throw new Error('Failed to fetch product quality snapshot');
      return response.json();
    },

    async getProductPlanning(organizationId: string): Promise<ProductPlanningSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/product-planning`);
      if (!response.ok) throw new Error('Failed to fetch product planning snapshot');
      return response.json();
    },

    async createProductSprint(productId: string, payload: {
      name: string;
      goal?: string;
      startDate: string;
      endDate: string;
      capacityHours?: number;
      status?: ProductSprint['status'];
      metadata?: Record<string, unknown>;
    }): Promise<ProductSprint> {
      const response = await apiFetch(`/api/platform/products/${productId}/sprints`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create product sprint');
      return response.json();
    },

    async updateProductSprint(
      sprintId: string,
      payload: Partial<Pick<ProductSprint, 'name' | 'goal' | 'startDate' | 'endDate' | 'capacityHours' | 'velocityPoints' | 'status' | 'metadata'>>
    ): Promise<ProductSprint> {
      const response = await apiFetch(`/api/platform/product-sprints/${sprintId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to update product sprint');
      return response.json();
    },

    async addProductSprintItem(sprintId: string, payload: {
      backlogItemId: string;
      estimatePoints?: number;
      status?: ProductSprintItem['status'];
    }): Promise<ProductSprintItem> {
      const response = await apiFetch(`/api/platform/product-sprints/${sprintId}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to add product sprint item');
      return response.json();
    },

    async createProductRoadmapItem(productId: string, payload: {
      title: string;
      description?: string;
      horizon?: ProductRoadmapItem['horizon'];
      quarter?: string;
      year?: number;
      status?: ProductRoadmapItem['status'];
      priority?: ProductRoadmapItem['priority'];
      targetReleaseId?: string;
      metadata?: Record<string, unknown>;
    }): Promise<ProductRoadmapItem> {
      const response = await apiFetch(`/api/platform/products/${productId}/roadmap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create roadmap item');
      return response.json();
    },

    async createProductQualityCheck(backlogItemId: string, payload: {
      stage?: ProductQualityCheck['stage'];
      status?: ProductQualityCheck['status'];
      testPlan?: string;
      evidenceUrl?: string;
      blockerReason?: string;
      metadata?: Record<string, unknown>;
    }): Promise<ProductQualityCheck> {
      const response = await apiFetch(`/api/platform/product-backlog/${backlogItemId}/quality-checks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create product quality check');
      return response.json();
    },

    async updateProductQualityCheck(
      qualityCheckId: string,
      payload: Partial<Pick<ProductQualityCheck, 'status' | 'testPlan' | 'evidenceUrl' | 'blockerReason' | 'metadata'>>
    ): Promise<ProductQualityCheck> {
      const response = await apiFetch(`/api/platform/product-quality-checks/${qualityCheckId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to update product quality check');
      return response.json();
    },

    async getSupportIntakeCatalog(organizationId: string, kind: 'clients' | 'products'): Promise<Array<{id:string;name:string}>> {
      const items: Array<{id:string;name:string}> = [];
      let cursor: string | null = null;
      for (let page = 0; page < 20; page++) {
        const params = new URLSearchParams({kind});
        if (cursor) params.set('after', cursor);
        const response = await apiFetch(`/api/platform/organizations/${encodeURIComponent(organizationId)}/support/intake-catalog?${params}`);
        if (!response.ok) throw new Error('Catálogo de atendimento indisponível');
        const result: unknown = await response.json();
        if (!result || typeof result !== 'object' || !('items' in result) || !('nextCursor' in result)) throw new Error('Catálogo inválido');
        const data=result as {items:unknown;nextCursor:unknown};
        if (!Array.isArray(data.items) || data.items.length > 100 || data.items.some(item => !item || typeof item.id !== 'string' || typeof item.name !== 'string') || (data.nextCursor !== null && (typeof data.nextCursor !== 'string' || !data.items.length || data.nextCursor !== data.items[data.items.length-1].id || data.nextCursor === cursor))) throw new Error('Catálogo inválido');
        items.push(...data.items);
        if (data.nextCursor === null) return items;
        cursor=data.nextCursor as string;
      }
      throw new Error('Catálogo excede o limite de carregamento.');
    },

    async getSupportTickets(
      organizationId: string,
      filters: { status?: SupportTicket['status'] | 'all'; priority?: SupportTicket['priority'] | 'all' } = {}
    ): Promise<SupportTicket[]> {
      const params = new URLSearchParams({ organizationId });
      if (filters.status && filters.status !== 'all') params.set('status', filters.status);
      if (filters.priority && filters.priority !== 'all') params.set('priority', filters.priority);
      const response = await apiFetch(`/api/platform/support/tickets?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch support tickets');
      return response.json();
    },

    async createSupportTicket(payload: {
      organizationId: string;
      clientId?: string;
      productId?: string;
      projectId?: string;
      requesterId?: string;
      assignedTo?: string;
      title: string;
      description?: string;
      category?: string;
      priority?: SupportTicket['priority'];
      status?: SupportTicket['status'];
      slaHours?: number;
      metadata?: Record<string, unknown>;
    }): Promise<SupportTicket> {
      const response = await apiFetch('/api/platform/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) { const failure=await response.json().catch(()=>({})); throw new Error(failure.message || 'Não foi possível criar o chamado.'); }
      return response.json();
    },

    async handoffSupportTicket(ticketId: string, failedModuleName?: string): Promise<{ticketId:string;backlogItemId:string;alreadyLinked:boolean;status:SupportTicket['status']}> {
      const response=await apiFetch(`/api/platform/support/tickets/${ticketId}/development`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(failedModuleName ? {failedModuleName} : {})});
      if (!response.ok) {const failure=await response.json().catch(()=>({})); throw new Error(failure.message || 'Falha no encaminhamento.');}
      return response.json();
    },

    async updateSupportTicket(ticketId: string, payload: Partial<{
      assignedTo: string | null;
      title: string;
      description: string;
      category: string;
      priority: SupportTicket['priority'];
      status: SupportTicket['status'];
      satisfactionRating: number;
      metadata: Record<string, unknown>;
      createBacklogItem: boolean;
    }>): Promise<SupportTicket> {
      const response = await apiFetch(`/api/platform/support/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to update support ticket');
      return response.json();
    },

    async getTicketInteractions(ticketId: string): Promise<TicketInteraction[]> {
      const response = await apiFetch(`/api/platform/support/tickets/${ticketId}/interactions`);
      if (!response.ok) throw new Error('Failed to fetch ticket interactions');
      return response.json();
    },

    async addTicketInteraction(ticketId: string, payload: {
      content: string;
      interactionType?: TicketInteraction['interactionType'];
      isInternal?: boolean;
      metadata?: Record<string, unknown>;
    }): Promise<TicketInteraction> {
      const response = await apiFetch(`/api/platform/support/tickets/${ticketId}/interactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create ticket interaction');
      return response.json();
    },

    async getSupportEscalations(organizationId: string): Promise<SupportEscalationSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/support/escalations`);
      if (!response.ok) throw new Error('Failed to fetch support escalations');
      return response.json();
    },

    async runSupportEscalationSweep(organizationId: string): Promise<SupportEscalationSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/support/escalations/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Failed to run support escalation sweep');
      return response.json();
    },

    async getDevFireSnapshot(organizationId: string): Promise<DevFireSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/dev-fire`);
      if (!response.ok) throw new Error('Failed to fetch Dev Fire snapshot');
      return response.json();
    },

    async declareDevFire(ticketId: string, payload: {
      severity?: DevFireIncident['severity'];
      impactSummary: string;
      mitigationPlan?: string;
      commanderId?: string;
      developerOwnerId?: string;
      metadata?: Record<string, unknown>;
    }): Promise<DevFireIncident> {
      const response = await apiFetch(`/api/platform/support/tickets/${ticketId}/dev-fire`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to declare Dev Fire');
      return response.json();
    },

    async updateDevFireIncident(
      incidentId: string,
      payload: Partial<Pick<DevFireIncident, 'status' | 'severity' | 'impactSummary' | 'mitigationPlan' | 'rootCause' | 'resolutionSummary' | 'commanderId' | 'developerOwnerId' | 'metadata'>>
    ): Promise<DevFireIncident> {
      const response = await apiFetch(`/api/platform/dev-fire/${incidentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to update Dev Fire incident');
      return response.json();
    },

    async getKnowledgeArticles(organizationId: string): Promise<KnowledgeArticle[]> {
      const response = await apiFetch(`/api/platform/knowledge/articles?organizationId=${encodeURIComponent(organizationId)}`);
      if (!response.ok) throw new Error('Failed to fetch knowledge articles');
      return response.json();
    },

    async getCustomerSuccessActions(organizationId: string): Promise<CustomerSuccessAction[]> {
      const response = await apiFetch(`/api/platform/customer-success/actions?organizationId=${encodeURIComponent(organizationId)}`);
      if (!response.ok) throw new Error('Failed to fetch customer success actions');
      return response.json();
    },

    async createCustomerSuccessAction(payload: {
      organizationId: string;
      clientId?: string;
      ownerId?: string;
      title: string;
      description?: string;
      actionType?: CustomerSuccessAction['actionType'];
      status?: CustomerSuccessAction['status'];
      dueDate?: string;
      healthSignal?: string;
      metadata?: Record<string, unknown>;
    }): Promise<CustomerSuccessAction> {
      const response = await apiFetch('/api/platform/customer-success/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create customer success action');
      return response.json();
    },

    async updateCustomerSuccessAction(
      actionId: string,
      payload: Partial<{
        ownerId: string | null;
        title: string;
        description: string | null;
        actionType: CustomerSuccessAction['actionType'];
        status: CustomerSuccessAction['status'];
        dueDate: string | null;
        healthSignal: string | null;
        metadata: Record<string, unknown>;
      }>
    ): Promise<CustomerSuccessAction> {
      const response = await apiFetch(`/api/platform/customer-success/actions/${actionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to update customer success action');
      return response.json();
    },

    async getClient360(clientId: string): Promise<Client360Snapshot> {
      const response = await apiFetch(`/api/platform/clients/${clientId}/360`);
      if (!response.ok) throw new Error('Failed to fetch client 360 snapshot');
      return response.json();
    },

    async getCustomerHealth(organizationId: string): Promise<CustomerHealthSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/customer-health`);
      if (!response.ok) throw new Error('Failed to fetch customer health');
      return response.json();
    },

    async getPostSalesOperations(organizationId: string): Promise<PostSalesOperationsSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/post-sales-operations`);
      if (!response.ok) throw new Error('Failed to fetch post-sales operations');
      return response.json();
    },

    async bootstrapProjectTemplate(projectId: string, templateId: string): Promise<ProjectExecutionWorkspace & { templateApplication: { state: 'applied' | 'already_applied'; phaseCount: number; taskCount: number; checklistCount: number } }> {
      const response = await apiFetch(`/api/platform/projects/${projectId}/bootstrap-template`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateId })
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel aplicar o template'); }
      return response.json();
    },

    async getAppointments(organizationId: string): Promise<Appointment[]> {
      const response = await apiFetch(`/api/platform/appointments?organizationId=${encodeURIComponent(organizationId)}`);
      if (!response.ok) throw new Error('Failed to fetch appointments');
      return response.json();
    },

    async createAppointment(payload: Omit<Appointment, 'id' | 'createdAt' | 'updatedAt'>): Promise<Appointment> {
      const response = await apiFetch('/api/platform/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create appointment');
      return response.json();
    },

    async updateAppointment(
      appointmentId: string,
      payload: Partial<{
        clientId: string | null;
        projectId: string | null;
        consultantId: string | null;
        type: Appointment['type'];
        appointmentDate: string;
        appointmentTime: string;
        durationMinutes: number;
        observations: string | null;
        status: Appointment['status'];
      }>
    ): Promise<Appointment> {
      const response = await apiFetch(`/api/platform/appointments/${appointmentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to update appointment');
      return response.json();
    },

    async deleteAppointment(appointmentId: string): Promise<void> {
      const response = await apiFetch(`/api/platform/appointments/${appointmentId}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete appointment');
    },

    async getTimeLogs(organizationId: string): Promise<TimeLogEntry[]> {
      const response = await apiFetch(`/api/platform/time-logs?organizationId=${encodeURIComponent(organizationId)}`);
      if (!response.ok) throw new Error('Failed to fetch time logs');
      return response.json();
    },

    async getTimeLogInsights(organizationId: string): Promise<TimeLogInsights> {
      const response = await apiFetch(`/api/platform/time-logs/insights?organizationId=${encodeURIComponent(organizationId)}`);
      if (!response.ok) throw new Error('Failed to fetch time log insights');
      return response.json();
    },

    async createTimeLog(
      payload: Omit<TimeLogEntry, 'id' | 'createdAt' | 'updatedAt' | 'approvalStatus' | 'approvedBy' | 'approvedAt'>
    ): Promise<TimeLogEntry> {
      const response = await apiFetch('/api/platform/time-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create time log');
      return response.json();
    },

    async updateTimeLogApproval(
      timeLogId: string,
      approvalStatus: TimeLogEntry['approvalStatus']
    ): Promise<TimeLogEntry> {
      const response = await apiFetch(`/api/platform/time-logs/${timeLogId}/approval`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvalStatus })
      });
      if (!response.ok) throw new Error('Failed to update time log approval');
      return response.json();
    },

    async getClientPortalSnapshot(projectId: string): Promise<ClientPortalSnapshot> {
      const response = await apiFetch(`/api/platform/portal/projects/${projectId}`);
      if (!response.ok) throw new Error('Failed to fetch client portal snapshot');
      return response.json();
    },

    async getClientPortalOverview(organizationId: string): Promise<{
      projects: Array<{id: string; name: string; status: string; progress: number; forecastDate: string | null}>;
      tickets: Array<{id: string; title: string; status: string; priority: string; updatedAt: string | null}>;
      projectsTruncated: boolean; ticketsTruncated: boolean;
    }> {
      const response = await apiFetch(`/api/platform/organizations/${encodeURIComponent(organizationId)}/portal/overview`);
      if (!response.ok) throw new Error('Não foi possível consultar o portal.');
      return response.json();
    },

    async getClientPortalProjects(organizationId: string): Promise<ClientPortalProjectSummary[]> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/portal/projects`);
      if (!response.ok) throw new Error('Failed to fetch portal projects');
      return response.json();
    },

    async getClientPortalTickets(organizationId: string): Promise<SupportTicket[]> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/portal/tickets`);
      if (!response.ok) throw new Error('Failed to fetch portal tickets');
      return response.json();
    },

    async getClientPortalTicket(ticketId: string): Promise<ClientPortalTicketSnapshot> {
      const response = await apiFetch(`/api/platform/portal/tickets/${ticketId}`);
      if (!response.ok) throw new Error('Failed to fetch portal ticket');
      return response.json();
    },

    async getClientPortalAccessProfiles(organizationId: string): Promise<ClientPortalAccessProfile[]> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/portal/access-profiles`);
      if (!response.ok) throw new Error('Failed to fetch portal access profiles');
      return response.json();
    },

    async createClientPortalAccessProfile(payload: {
      organizationId: string;
      userId: string;
      clientId?: string;
      profile?: ClientPortalAccessProfile['profile'];
      projectScope?: ClientPortalAccessProfile['projectScope'];
      projectIds?: string[];
      isActive?: boolean;
      metadata?: Record<string, unknown>;
    }): Promise<ClientPortalAccessProfile> {
      const response = await apiFetch('/api/platform/portal/access-profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create portal access profile');
      return response.json();
    },

    async addClientPortalComment(projectId: string, content: string): Promise<ClientPortalSnapshot> {
      const response = await apiFetch(`/api/platform/portal/projects/${projectId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content })
      });
      if (!response.ok) throw new Error('Failed to add portal comment');
      return response.json();
    },

    async uploadClientPortalDocument(payload: {
      projectId: string;
      file: File;
      projectPhaseId?: string;
      title?: string;
      category?: string;
    }): Promise<ClientPortalSnapshot> {
      const formData = new FormData();
      formData.append('file', payload.file);
      if (payload.projectPhaseId) formData.append('projectPhaseId', payload.projectPhaseId);
      if (payload.title) formData.append('title', payload.title);
      if (payload.category) formData.append('category', payload.category);

      const response = await apiFetch(`/api/platform/portal/projects/${payload.projectId}/documents/upload`, {
        method: 'POST',
        body: formData
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel enviar o arquivo'); }
      return response.json();
    },

    async approveClientPortalPhase(projectId: string, projectPhaseId: string): Promise<ClientPortalSnapshot> {
      const response = await apiFetch(`/api/platform/portal/projects/${projectId}/phases/${projectPhaseId}/approve`, {
        method: 'PATCH'
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel aceitar a fase'); }
      return response.json();
    },

    async approveClientPortalDocument(documentId: string): Promise<ClientPortalSnapshot> {
      const response = await apiFetch(`/api/platform/portal/documents/${documentId}/approve`, {
        method: 'PATCH'
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel alterar o documento'); }
      return response.json();
    },

    async completeClientPortalChecklistItem(checklistItemId: string): Promise<ClientPortalSnapshot> {
      const response = await apiFetch(`/api/platform/portal/checklists/${checklistItemId}/complete`, {
        method: 'PATCH'
      });
      if (!response.ok) throw new Error('Failed to complete portal checklist item');
      return response.json();
    },

    async confirmClientPortalAppointment(appointmentId: string): Promise<ClientPortalSnapshot> {
      const response = await apiFetch(`/api/platform/portal/appointments/${appointmentId}/confirm`, {
        method: 'PATCH'
      });
      if (!response.ok) throw new Error('Failed to confirm portal appointment');
      return response.json();
    },

    async getProjectWorkspace(projectId: string): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/projects/${projectId}/workspace`);
      if (!response.ok) throw new Error('Failed to fetch project workspace');
      return response.json();
    },

    async getProjectTaskAssignees(projectId: string): Promise<Array<{id:string;name:string}>> {
      const response=await apiFetch(`/api/platform/projects/${encodeURIComponent(projectId)}/task-assignees`);
      if (!response.ok) {const failure=await response.json().catch(()=>({})); throw new Error(failure.message || failure.error || 'Não foi possível carregar responsáveis');}
      return response.json();
    },

    async createProjectTask(
      projectId: string,
      payload: {
        title: string;
        phaseId?: string | null;
        description?: string;
        priority?: 'low' | 'medium' | 'high' | 'critical';
        dueDate?: string;
        estimatedHours?: number;
        assigneeId?: string | null;
      }
    ): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/projects/${projectId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel atualizar o item'); }
      return response.json();
    },

    async createProjectChecklistItem(
      projectId: string,
      payload: {
        title: string;
        projectPhaseId?: string | null;
        description?: string;
        isRequired?: boolean;
      }
    ): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/projects/${projectId}/checklist-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel atualizar o item'); }
      return response.json();
    },

    async createProjectTraining(
      projectId: string,
      payload: {
        moduleName: string;
        projectPhaseId?: string | null;
        trainingDate: string;
        durationHours?: number;
        participants?: string[];
        consultantId?: string | null;
      }
    ): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/projects/${projectId}/trainings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel atualizar o item'); }
      return response.json();
    },

    async createProjectPhase(
      projectId: string,
      payload: {
        name: string;
        description?: string;
        targetDate?: string | null;
      }
    ): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/projects/${projectId}/phases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create project phase');
      return response.json();
    },

    async updateProjectTraining(
      trainingId: string,
      payload: {
        status?: 'scheduled' | 'completed' | 'cancelled';
        trainingDate?: string | null;
        durationHours?: number;
      }
    ): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/project-trainings/${trainingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel atualizar o item'); }
      return response.json();
    },

    async getCorporateUniversity(organizationId: string): Promise<CorporateUniversitySnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/corporate-university`);
      if (!response.ok) throw new Error('Failed to fetch corporate university');
      return response.json();
    },

    async getQualityGovernance(organizationId: string): Promise<QualityGovernanceSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/quality-governance`);
      if (!response.ok) throw new Error('Failed to fetch quality governance');
      return response.json();
    },

    async getContractManagement(organizationId: string): Promise<ContractManagementSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/contracts`);
      if (!response.ok) throw new Error('Failed to fetch contracts');
      return response.json();
    },

    async createClientContract(payload: {
      organizationId: string;
      clientId?: string;
      productId?: string;
      contractNumber: string;
      title: string;
      contractType?: ClientContract['contractType'];
      status?: ClientContract['status'];
      startDate: string;
      endDate: string;
      renewalNoticeDays?: number;
      valueMonthly?: number;
      valueTotal?: number;
      recurrenceStatus?: ClientContract['recurrenceStatus'];
      renewalDate?: string;
      monthlyRecurringValue?: number;
      currency?: string;
      adjustmentIndex?: string;
      adjustmentMonth?: number;
      financialVisibility?: ClientContract['financialVisibility'];
      responsibleId?: string;
      metadata?: Record<string, unknown>;
    }): Promise<ClientContract> {
      const response = await apiFetch('/api/platform/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create contract');
      return response.json();
    },

    async createClientContractAdditive(contractId: string, payload: {
      additiveNumber: string;
      title: string;
      additiveType?: ClientContractAdditive['additiveType'];
      effectiveDate?: string;
      valueDelta?: number;
      description?: string;
      metadata?: Record<string, unknown>;
    }): Promise<ClientContractAdditive> {
      const response = await apiFetch(`/api/platform/contracts/${contractId}/additives`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create contract additive');
      return response.json();
    },

    async getContractBilling(organizationId: string): Promise<ContractBillingSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/contract-billing`);
      if (!response.ok) throw new Error('Failed to fetch contract billing');
      return response.json();
    },

    async createContractInvoice(payload: {
      organizationId: string;
      contractId: string;
      clientId?: string;
      invoiceNumber: string;
      referenceMonth: string;
      dueDate: string;
      amount: number;
      currency?: string;
      status?: ContractInvoice['status'];
      paymentMethod?: string;
      notes?: string;
      metadata?: Record<string, unknown>;
    }): Promise<ContractInvoice> {
      const response = await apiFetch('/api/platform/contract-invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create contract invoice');
      return response.json();
    },

    async updateContractInvoice(invoiceId: string, payload: {
      status?: ContractInvoice['status'];
      paidAt?: string | null;
      paymentMethod?: string;
      notes?: string;
      amount?: number;
      dueDate?: string;
    }): Promise<ContractInvoice> {
      const response = await apiFetch(`/api/platform/contract-invoices/${invoiceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to update contract invoice');
      return response.json();
    },

    async getContractCollections(organizationId: string): Promise<ContractCollectionSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/contract-collections`);
      if (!response.ok) throw new Error('Failed to fetch contract collections');
      return response.json();
    },

    async createContractCollectionAction(payload: {
      organizationId: string;
      invoiceId: string;
      actionType?: ContractCollectionAction['actionType'];
      channel?: ContractCollectionAction['channel'];
      status?: ContractCollectionAction['status'];
      title: string;
      notes?: string;
      nextActionAt?: string;
      promisedPaymentDate?: string;
      assignedTo?: string;
      metadata?: Record<string, unknown>;
    }): Promise<ContractCollectionAction> {
      const response = await apiFetch('/api/platform/contract-collection-actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create collection action');
      return response.json();
    },

    async updateContractCollectionAction(actionId: string, payload: {
      status?: ContractCollectionAction['status'];
      notes?: string;
      nextActionAt?: string | null;
      promisedPaymentDate?: string | null;
    }): Promise<ContractCollectionAction> {
      const response = await apiFetch(`/api/platform/contract-collection-actions/${actionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to update collection action');
      return response.json();
    },

    async getRevenueForecast(organizationId: string): Promise<RevenueForecastSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/revenue-forecast`);
      if (!response.ok) throw new Error('Failed to fetch revenue forecast');
      return response.json();
    },

    async createRevenueForecastScenario(payload: {
      organizationId: string;
      name: string;
      scenarioType?: RevenueForecastScenario['scenarioType'];
      horizonMonths?: number;
      collectionRate?: number;
      churnRate?: number;
      growthRate?: number;
      notes?: string;
      metadata?: Record<string, unknown>;
    }): Promise<RevenueForecastScenario> {
      const response = await apiFetch('/api/platform/revenue-forecast-scenarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create revenue forecast scenario');
      return response.json();
    },

    async getContractProfitability(organizationId: string): Promise<ContractProfitabilitySnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/contract-profitability`);
      if (!response.ok) throw new Error('Failed to fetch contract profitability');
      return response.json();
    },

    async createContractCostAllocation(payload: {
      organizationId: string;
      contractId: string;
      clientId?: string;
      costType?: ContractCostAllocation['costType'];
      title: string;
      amount: number;
      currency?: string;
      competenceMonth?: string;
      recurrence?: ContractCostAllocation['recurrence'];
      notes?: string;
      metadata?: Record<string, unknown>;
    }): Promise<ContractCostAllocation> {
      const response = await apiFetch('/api/platform/contract-cost-allocations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create contract cost allocation');
      return response.json();
    },

    async getFinancialApprovals(organizationId: string): Promise<FinancialApprovalsSnapshot> {
      const response = await apiFetch(`/api/platform/organizations/${organizationId}/financial-approvals`);
      if (!response.ok) throw new Error('Failed to fetch financial approvals');
      return response.json();
    },

    async createFinancialApprovalRequest(payload: {
      organizationId: string;
      entityType?: FinancialApprovalRequest['entityType'];
      entityId?: string;
      requestType?: FinancialApprovalRequest['requestType'];
      title: string;
      priority?: FinancialApprovalRequest['priority'];
      amount?: number;
      financialImpact?: number;
      justification?: string;
      metadata?: Record<string, unknown>;
    }): Promise<FinancialApprovalRequest> {
      const response = await apiFetch('/api/platform/financial-approval-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create financial approval request');
      return response.json();
    },

    async decideFinancialApprovalRequest(requestId: string, payload: {
      status: 'approved' | 'rejected' | 'cancelled';
      decisionNotes?: string;
    }): Promise<FinancialApprovalRequest> {
      const response = await apiFetch(`/api/platform/financial-approval-requests/${requestId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to decide financial approval request');
      return response.json();
    },

    async createQualityAudit(payload: {
      organizationId: string;
      title: string;
      scope?: string;
      auditType?: QualityAudit['auditType'];
      scheduledDate?: string;
      auditorId?: string;
      score?: number;
      findingsSummary?: string;
      metadata?: Record<string, unknown>;
    }): Promise<QualityAudit> {
      const response = await apiFetch('/api/platform/quality/audits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create quality audit');
      return response.json();
    },

    async createQualityNonconformity(payload: {
      organizationId: string;
      auditId?: string;
      clientId?: string;
      projectId?: string;
      productId?: string;
      sourceTicketId?: string;
      title: string;
      description?: string;
      severity?: QualityNonconformity['severity'];
      category?: string;
      rootCause?: string;
      containmentAction?: string;
      responsibleId?: string;
      dueDate?: string;
      metadata?: Record<string, unknown>;
    }): Promise<QualityNonconformity> {
      const response = await apiFetch('/api/platform/quality/nonconformities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create nonconformity');
      return response.json();
    },

    async createQualityAction(payload: {
      organizationId: string;
      nonconformityId?: string;
      actionType?: QualityAction['actionType'];
      title: string;
      description?: string;
      ownerId?: string;
      dueDate?: string;
      metadata?: Record<string, unknown>;
    }): Promise<QualityAction> {
      const response = await apiFetch('/api/platform/quality/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create quality action');
      return response.json();
    },

    async createCorporateLearningPath(payload: {
      organizationId: string;
      productId?: string;
      name: string;
      description?: string;
      audience?: CorporateLearningPath['audience'];
      required?: boolean;
      skillTags?: string[];
      metadata?: Record<string, unknown>;
    }): Promise<CorporateLearningPath> {
      const response = await apiFetch('/api/platform/corporate-university/learning-paths', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create learning path');
      return response.json();
    },

    async createCorporateCertification(payload: {
      organizationId: string;
      learningPathId?: string;
      name: string;
      description?: string;
      requiredScore?: number;
      validityMonths?: number;
      metadata?: Record<string, unknown>;
    }): Promise<CorporateCertification> {
      const response = await apiFetch('/api/platform/corporate-university/certifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create certification');
      return response.json();
    },

    async createCorporateCertificationAward(payload: {
      organizationId: string;
      certificationId: string;
      userId?: string;
      clientId?: string;
      status?: CorporateCertificationAward['status'];
      score?: number;
      metadata?: Record<string, unknown>;
    }): Promise<CorporateCertificationAward> {
      const response = await apiFetch('/api/platform/corporate-university/awards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to issue certification');
      return response.json();
    },

    async createCorporateSkillAssessment(payload: {
      organizationId: string;
      userId?: string;
      clientId?: string;
      skillName: string;
      level?: number;
      targetLevel?: number;
      source?: CorporateSkillAssessment['source'];
      metadata?: Record<string, unknown>;
    }): Promise<CorporateSkillAssessment> {
      const response = await apiFetch('/api/platform/corporate-university/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to create skill assessment');
      return response.json();
    },

    async updateProjectPhase(
      projectPhaseId: string,
      payload: {
        name?: string;
        description?: string | null;
        targetDate?: string | null;
        status?: 'pending' | 'in_progress' | 'completed' | 'blocked';
      }
    ): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/project-phases/${projectPhaseId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel atualizar a fase'); }
      return response.json();
    },

    async deleteProjectPhase(projectPhaseId: string): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/project-phases/${projectPhaseId}`, {
        method: 'DELETE'
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel excluir a fase'); }
      return response.json();
    },

    async reopenProjectPhase(projectPhaseId: string, reason: string): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/project-phases/${projectPhaseId}/reopen`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason })
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel reabrir a fase'); }
      return response.json();
    },

    async promoteProjectPhase(projectPhaseId: string): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/project-phases/${projectPhaseId}/promote`, {
        method: 'POST'
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel avancar a fase'); }
      return response.json();
    },

    async updateChecklistItem(checklistItemId: string, payload: { isCompleted: boolean }): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/project-checklists/${checklistItemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel atualizar o item'); }
      return response.json();
    },

    async updateChecklistDetails(
      checklistItemId: string,
      payload: {
        title?: string;
        description?: string | null;
        isRequired?: boolean;
        projectPhaseId?: string | null;
      }
    ): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/project-checklists/${checklistItemId}/details`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel atualizar o item'); }
      return response.json();
    },

    async deleteChecklistItem(checklistItemId: string): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/project-checklists/${checklistItemId}`, {
        method: 'DELETE'
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel atualizar o item'); }
      return response.json();
    },

    async updateProjectTaskExecution(
      taskId: string,
      payload: {
        title?: string;
        description?: string;
        phaseId?: string | null;
        status?: string;
        progress?: number;
        priority?: 'low' | 'medium' | 'high' | 'critical';
        dueDate?: string | null;
        destinationIndex?: number;
        assigneeId?: string | null;
      }
    ): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/project-tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel atualizar o item'); }
      return response.json();
    },

    async addProjectComment(
      projectId: string,
      payload: { organizationId: string; projectPhaseId?: string | null; content: string }
    ): Promise<ProjectExecutionWorkspace> {
      const response = await apiFetch(`/api/platform/projects/${projectId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || error.error || 'Nao foi possivel registrar o comentario'); }
      return response.json();
    }
  }
};
