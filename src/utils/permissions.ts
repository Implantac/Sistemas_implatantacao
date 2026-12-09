import type { User } from '../types';

type UserRoleLike = User['role'] | string | undefined | null;
type AccessProfile =
  | 'admin'
  | 'implementation'
  | 'support'
  | 'development'
  | 'customer_success'
  | 'financial'
  | 'client'
  | 'limited';

const normalizeAccessProfile = (role: UserRoleLike): AccessProfile => {
  const value = String(role || 'trainee').toLowerCase();

  if (['admin_saas', 'admin', 'administrator', 'super_admin'].includes(value)) return 'admin';
  if (['project_manager', 'gestor', 'gerente', 'pmo'].includes(value)) return 'implementation';
  if (['consultant', 'consultor', 'implantacao', 'implementation'].includes(value)) return 'implementation';
  if (['support', 'suporte', 'support_user', 'analista_suporte'].includes(value)) return 'support';
  if (['development', 'desenvolvimento', 'developer', 'dev', 'qa'].includes(value)) return 'development';
  if (['customer_success', 'cs', 'pos_venda', 'pos-venda', 'posvenda', 'success'].includes(value)) return 'customer_success';
  if (['financial', 'financeiro', 'billing', 'cobranca'].includes(value)) return 'financial';
  if (['client_director', 'cliente', 'client', 'customer'].includes(value)) return 'client';

  return 'limited';
};

const SECTION_ACCESS_BY_PROFILE: Record<Exclude<AccessProfile, 'admin'>, Set<string>> = {
  implementation: new Set([
    'dashboard',
    'operations',
    'clients',
    'products',
    'methodologies',
    'templates',
    'documents',
    'projects',
    'tasks',
    'appointments',
    'timeLogs',
    'visits',
    'communication',
    'timeline',
    'risks',
    'reports',
    'training',
    'analytics',
  ]),
  support: new Set(['support', 'posSales']),
  development: new Set(['development', 'products', 'tasks', 'projects', 'reports']),
  customer_success: new Set(['posSales', 'clients', 'portal', 'feedback', 'training', 'appointments']),
  financial: new Set(['posSales', 'costs', 'reports', 'analytics']),
  client: new Set(['portal', 'support']),
  limited: new Set(['tasks', 'training']),
};

export const isPrivilegedProjectRole = (role: UserRoleLike): boolean =>
  ['admin', 'implementation'].includes(normalizeAccessProfile(role));

export const canViewProjectFinancials = (role: UserRoleLike): boolean =>
  ['admin', 'financial'].includes(normalizeAccessProfile(role));

export const canAccessSection = (role: UserRoleLike, sectionId: string): boolean => {
  if (sectionId === 'support' && ['project_manager','gestor','gerente','pmo'].includes(String(role).toLowerCase())) return true;
  const profile = normalizeAccessProfile(role);

  if (profile === 'admin') {
    return true;
  }

  return SECTION_ACCESS_BY_PROFILE[profile].has(sectionId);
};
