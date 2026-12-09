import { z } from 'zod';
import { USER_ROLE_VALUES } from '../utils/userRoles';

// Company validation schemas
export const companySchema = z.object({
  name: z.string().min(1, 'Razão social é obrigatória'),
  fantasyName: z.string().min(1, 'Nome fantasia é obrigatório'),
  cnpj: z.string().regex(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/, 'CNPJ inválido'),
  email: z.string().email('Email inválido'),
  phone: z.string().min(1, 'Telefone é obrigatório'),
  address: z.object({
    street: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    zipCode: z.string().optional(),
  }).optional(),
  contractData: z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    value: z.number().optional(),
    status: z.string().optional(),
  }).optional(),
});

// User validation schemas
const companyIdSchema = z.string().refine((val) => val === 'saas_company' || /^[0-9a-fA-F-]{36}$/.test(val), {
  message: 'Empresa inválida',
});

export const createUserSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  email: z.string().email('Email inválido'),
  role: z.enum(USER_ROLE_VALUES),
  // Allow explicit null (frontend may send null) — server will map null/undefined to 'saas_company'
  companyId: z.union([companyIdSchema, z.null()]),
  permissions: z.array(z.string()).optional(),
  password: z.string().min(8, 'Senha deve ter pelo menos 8 caracteres')
    .regex(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Senha deve conter maiúscula, minúscula e número'),
  // confirmPassword is optional in the schema — equality is enforced server-side
  confirmPassword: z.string().optional(),
});

export const updateUserSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').optional(),
  email: z.string().email('Email inválido').optional(),
  role: z.enum(USER_ROLE_VALUES).optional(),
  companyId: companyIdSchema.optional(),
  permissions: z.array(z.string()).optional(),
  password: z.string().min(8, 'Senha deve ter pelo menos 8 caracteres')
    .regex(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Senha deve conter maiúscula, minúscula e número')
    .optional(),
  confirmPassword: z.string().optional(),
}).refine((data) => {
  if (data.password || data.confirmPassword) {
    return data.password === data.confirmPassword;
  }
  return true;
}, {
  message: 'Senhas não coincidem',
  path: ['confirmPassword']
});

// Project validation schemas
export const projectSchema = z.object({
  name: z.string().min(1, 'Nome do projeto é obrigatório'),
  description: z.string().optional(),
  companyId: z.string().min(1, 'Empresa é obrigatória'),
  organizationId: z.string().optional(),
  clientId: z.string().optional(),
  systemName: z.string().optional(),
  forecastDate: z.string().optional(),
  consultantResponsibleId: z.string().optional(),
  methodologyId: z.string().optional(),
  templateId: z.string().optional(),
  status: z.enum(['planning', 'in_progress', 'review', 'completed', 'delayed', 'cancelled']),
  progress: z.number().min(0).max(100).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  budget: z.number().min(0).optional(),
  spent: z.number().min(0).optional(),
  managerId: z.string().optional(),
  phases: z.array(z.object({
    id: z.string(),
    name: z.string(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  })).optional(),
});

// Task validation schemas
export const taskSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório'),
  description: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'in_review', 'blocked', 'done']),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  assigneeId: z.string().optional(),
  reporterId: z.string().optional(),
  dueDate: z.string().optional(),
  projectId: z.string().optional(),
  phaseId: z.string().optional(),
  progress: z.number().min(0).max(100).optional(),
  estimatedHours: z.number().min(0).optional(),
  actualHours: z.number().min(0).optional(),
  tags: z.array(z.string()).optional(),
});

// Risk validation schemas
export const riskSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório'),
  description: z.string().optional(),
  level: z.enum(['low', 'medium', 'high', 'critical']),
  status: z.enum(['open', 'mitigated', 'closed']),
  probability: z.number().min(0).max(100).optional(),
  impact: z.number().min(0).max(100).optional(),
  riskScore: z.number().min(0).max(100).optional(),
  mitigation: z.string().optional(),
  actionPlan: z.string().optional(),
  ownerId: z.string().optional(),
  projectId: z.string().optional(),
  companyId: z.string().optional(),
});

// Message validation schemas
export const messageSchema = z.object({
  content: z.string().min(1, 'Conteúdo é obrigatório'),
  senderId: z.string().min(1, 'Remetente é obrigatório'),
  type: z.enum(['text', 'system', 'file']),
  projectId: z.string().optional(),
  companyId: z.string().optional(),
  attachments: z.array(z.object({
    name: z.string(),
    url: z.string(),
    type: z.string(),
  })).optional(),
  recipients: z.array(z.string()).optional(),
  mentions: z.array(z.string()).optional(),
});

// Validation helper functions
export const validateData = <T>(schema: z.ZodSchema<T>, data: unknown): { success: true; data: T } | { success: false; error: z.ZodError } => {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error };
};

export const validateCompany = (data: unknown) => validateData(companySchema, data);
export const validateUserCreate = (data: unknown) => validateData(createUserSchema, data);
export const validateUserUpdate = (data: unknown) => validateData(updateUserSchema, data);
export const validateProject = (data: unknown) => validateData(projectSchema, data);
export const validateTask = (data: unknown) => validateData(taskSchema, data);
export const validateRisk = (data: unknown) => validateData(riskSchema, data);
export const validateMessage = (data: unknown) => validateData(messageSchema, data);

// Sanitization functions
export const sanitizeString = (str: string): string => {
  return str.trim().replace(/[<>]/g, '');
};

export const sanitizeEmail = (email: string): string => {
  return email.toLowerCase().trim();
};

export const sanitizeHtml = (html: string): string => {
  // Basic HTML sanitization - remove script tags and dangerous attributes
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+="[^"]*"/gi, '')
    .replace(/javascript:[^"]*/gi, '');
};
