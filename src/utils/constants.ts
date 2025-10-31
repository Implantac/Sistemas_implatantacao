export const APP_CONFIG = {
  name: 'IMPLANTAÇÃO USE SISTEMAS',
  version: '2.0.0',
  description: 'Sistema de Acompanhamento de Implantações',
  company: 'USE Sistemas',
  supportEmail: 'etcsuporte889@gmail.com',
  maxFileSize: 10 * 1024 * 1024, // 10MB
  allowedFileTypes: ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.png', '.jpg', '.jpeg', '.zip'],
  sessionTimeout: 30 * 60 * 1000, // 30 minutes
  autoSaveInterval: 5 * 60 * 1000, // 5 minutes
  refreshInterval: 30 * 1000, // 30 seconds
};

export const USER_ROLES = {
  ADMIN_SAAS: 'admin_saas',
  PROJECT_MANAGER: 'project_manager',
  CONSULTANT: 'consultant',
  CLIENT_DIRECTOR: 'client_director',
  TRAINEE: 'trainee'
} as const;

export const PROJECT_STATUS = {
  PLANNING: 'planning',
  IN_PROGRESS: 'in_progress',
  REVIEW: 'review',
  COMPLETED: 'completed',
  DELAYED: 'delayed',
  CANCELLED: 'cancelled'
} as const;

export const TASK_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  BLOCKED: 'blocked'
} as const;

export const RISK_LEVELS = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
} as const;

export const NOTIFICATION_TYPES = {
  TASK_ASSIGNED: 'task_assigned',
  DEADLINE_APPROACHING: 'deadline_approaching',
  RISK_IDENTIFIED: 'risk_identified',
  MESSAGE_RECEIVED: 'message_received',
  SYSTEM: 'system'
} as const;

export const CHART_COLORS = {
  primary: '#1a2234',
  accent: '#ff9800',
  success: '#4CAF50',
  warning: '#FFC107',
  danger: '#F44336',
  info: '#2196F3',
  violet: '#8B5CF6',
  blue: '#3B82F6',
  green: '#10B981',
  red: '#EF4444',
  yellow: '#F59E0B',
  purple: '#8B5CF6',
  orange: '#F97316'
};