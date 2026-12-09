export const USER_ROLE_VALUES = [
  'admin_saas',
  'project_manager',
  'consultant',
  'support',
  'development',
  'customer_success',
  'financial',
  'client_director',
  'trainee',
] as const;

export type AppUserRole = (typeof USER_ROLE_VALUES)[number];

export const USER_ROLE_OPTIONS: Array<{ value: AppUserRole; label: string }> = [
  { value: 'admin_saas', label: 'Admin SaaS' },
  { value: 'project_manager', label: 'Implantação' },
  { value: 'consultant', label: 'Consultor de Implantação' },
  { value: 'support', label: 'Suporte' },
  { value: 'development', label: 'Desenvolvimento' },
  { value: 'customer_success', label: 'Pós-venda' },
  { value: 'financial', label: 'Financeiro' },
  { value: 'client_director', label: 'Cliente' },
  { value: 'trainee', label: 'Treinando' },
];

const ROLE_LABELS = new Map(USER_ROLE_OPTIONS.map((role) => [role.value, role.label]));

export const getUserRoleLabel = (role?: string | null): string =>
  ROLE_LABELS.get(role as AppUserRole) ?? 'Usuário';

export const getUserRoleDescription = (role?: string | null): string =>
  role === 'admin_saas' ? 'Acesso total ao sistema' : 'Acesso limitado por perfil';

export const DEFAULT_ROLE_PERMISSIONS: Record<AppUserRole, string[]> = {
  admin_saas: ['all'],
  project_manager: ['dashboard:view', 'projects:view', 'templates:view', 'documents:view', 'reports:view'],
  consultant: ['projects:view', 'tasks:write', 'communication:write', 'training:write'],
  support: ['support:view', 'support:create', 'support:update'],
  development: ['development:view', 'products:view', 'projects:view', 'reports:view'],
  customer_success: ['customer_success:view', 'clients:view', 'portal:view', 'feedback:write', 'training:view'],
  financial: ['financial:view', 'reports:view', 'dashboard:view'],
  client_director: ['portal:view', 'support:create', 'feedback:write'],
  trainee: ['tasks:view', 'training:view'],
};
