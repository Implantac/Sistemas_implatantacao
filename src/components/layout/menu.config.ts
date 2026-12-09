import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpenCheck,
  Building2,
  Calendar,
  CheckSquare,
  Clock,
  ClipboardList,
  Database,
  DollarSign,
  FileText,
  Folder,
  GraduationCap,
  Layers3,
  MessageCircle,
  MessageSquare,
  MonitorSmartphone,
  Plug,
  Package,
  Settings,
  Shield,
  SquareGanttChart,
  TrendingUp,
  Users,
  Zap,
  BarChart,
  Brain,
  FileJson,
  Headphones,
  PieChart,
  Upload,
  LayoutGrid,
} from 'lucide-react';
import type { User } from '../../types';
import { canAccessSection } from '../../utils/permissions';

export type UserRole = User['role'];
const DEFAULT_ROLE: UserRole = 'trainee';
export const SECTION_IDS = [
  'dashboard',
  'operations',
  'clients',
  'products',
  'support',
  'development',
  'methodologies',
  'templates',
  'documents',
  'appointments',
  'timeLogs',
  'portal',
  'posSales',
  'projects',
  'tasks',
  'visits',
  'communication',
  'timeline',
  'chat',
  'risks',
  'companies',
  'users',
  'costs',
  'reports',
  'training',
  'audit',
  'feedback',
  'analytics',
  'automation',
  'microAutomation',
  'performance',
  'insights',
  'data',
  'charts',
  'setup',
  'upload',
  'widgets',
  'integrations',
  'settings',
] as const;

export type SectionId = (typeof SECTION_IDS)[number];

export const isSectionId = (value: string): value is SectionId =>
  (SECTION_IDS as readonly string[]).includes(value);

export interface MenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  description?: string;
  children?: MenuItem[];
}

type MenuProfile =
  | 'admin'
  | 'implementation'
  | 'support'
  | 'development'
  | 'customer_success'
  | 'financial'
  | 'client'
  | 'limited';

const TENANT_SECTION_PERMISSIONS: Partial<Record<SectionId, string[]>> = {
  operations: ['dashboard:view'],
  clients: ['clients:view'],
  products: ['products:view'],
  support: ['support:view'],
  development: ['development:view'],
  methodologies: ['methodologies:view'],
  templates: ['templates:view'],
  documents: ['documents:view'],
  projects: ['projects:view'],
  tasks: ['projects:view'],
  appointments: ['appointments:view'],
  timeLogs: ['time_logs:view'],
  portal: ['portal:view'],
  posSales: ['customer_success:view', 'support:view', 'financial:view'],
  visits: ['appointments:view'],
  communication: ['projects:view', 'support:view'],
  timeline: ['projects:view', 'support:view', 'portal:view'],
  chat: ['projects:view', 'support:view'],
  risks: ['projects:view'],
  companies: ['organization:view'],
  users: ['organization:view'],
  costs: ['financial:view'],
  reports: ['reports:view', 'dashboard:view'],
  training: ['training:view', 'appointments:view'],
  audit: ['audit:view'],
  feedback: ['customer_success:view', 'portal:view'],
  analytics: ['dashboard:view'],
  automation: ['automation:view'],
  microAutomation: ['automation:view'],
  performance: ['performance:view'],
  insights: ['ai:view', 'dashboard:view'],
  data: ['data:manage'],
  charts: ['dashboard:view'],
  setup: ['organization:update'],
  upload: ['documents:view'],
  widgets: ['dashboard:view'],
  integrations: ['automation:view', 'dashboard:view'],
  settings: ['organization:update'],
};

const normalizeProfile = (role: UserRole | string): MenuProfile => {
  const value = String(role || DEFAULT_ROLE).toLowerCase();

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

const implementationItems: MenuItem[] = [
  { id: 'operations', label: 'Central de Implantação', icon: SquareGanttChart },
  { id: 'clients', label: 'Clientes', icon: Building2 },
  { id: 'products', label: 'Produtos', icon: Package },
  { id: 'methodologies', label: 'Metodologia', icon: BookOpenCheck },
  { id: 'templates', label: 'Templates', icon: Layers3 },
  { id: 'documents', label: 'Documentação', icon: FileText },
  { id: 'projects', label: 'Projetos', icon: Folder },
  { id: 'tasks', label: 'Tarefas', icon: CheckSquare },
  { id: 'appointments', label: 'Agenda', icon: Calendar },
  { id: 'timeLogs', label: 'Horas', icon: ClipboardList },
  { id: 'visits', label: 'Visitas', icon: Calendar },
  { id: 'timeline', label: 'Timeline', icon: Clock },
  { id: 'risks', label: 'Riscos', icon: AlertTriangle },
];

const supportItems: MenuItem[] = [
  { id: 'support', label: 'Fila de Chamados', icon: Headphones },
];

// Para evitar duplicação (mesmo recurso aparecendo em sessões diferentes),
// mantemos a lista de itens de suporte **somente** em supportItems.
// Qualquer item relacionado a suporte que hoje esteja em outro grupo deve ser removido.


const developmentItems: MenuItem[] = [
  { id: 'development', label: 'Central Dev', icon: Layers3 },
  { id: 'products', label: 'Backlog / Releases', icon: Package },
  { id: 'tasks', label: 'Tarefas', icon: CheckSquare },
  { id: 'projects', label: 'Homologação', icon: Folder },
  { id: 'reports', label: 'Indicadores Dev', icon: FileText },
];

const customerSuccessItems: MenuItem[] = [
  { id: 'posSales', label: 'Central de Pós-Vendas', icon: MonitorSmartphone },
  { id: 'clients', label: 'Health Score / Clientes 360', icon: Building2 },
  { id: 'portal', label: 'Portal do Cliente', icon: MonitorSmartphone },
  { id: 'feedback', label: 'NPS e Feedback', icon: MessageSquare },
  { id: 'training', label: 'Treinamentos', icon: GraduationCap },
  { id: 'appointments', label: 'Follow-ups', icon: Calendar },
];

const financialItems: MenuItem[] = [
  { id: 'costs', label: 'Financeiro Operacional', icon: DollarSign },
  { id: 'reports', label: 'Relatórios Financeiros', icon: FileText },
  { id: 'analytics', label: 'Indicadores', icon: TrendingUp },
];

const toolsItems: MenuItem[] = [
  { id: 'automation', label: 'Automação', icon: Zap },
  { id: 'microAutomation', label: 'Micro Automações', icon: Zap },
  { id: 'performance', label: 'Performance', icon: BarChart },
  { id: 'insights', label: 'Insights IA', icon: Brain },
  { id: 'data', label: 'Import/Export', icon: FileJson },
  { id: 'charts', label: 'Gráficos', icon: PieChart },
  { id: 'upload', label: 'Upload', icon: Upload },
  { id: 'widgets', label: 'Widgets', icon: LayoutGrid },
  { id: 'integrations', label: 'Integrações', icon: Plug },
];

const requiredManagementItems: MenuItem[] = [
  { id: 'companies', label: 'Empresas', icon: Building2 },
  { id: 'users', label: 'Usuários', icon: Users },
  { id: 'audit', label: 'Auditoria', icon: Shield },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

const extraManagementItems: MenuItem[] = [
  { id: 'setup', label: 'Setup BD', icon: Database },
];

const managementItems: MenuItem[] = [...requiredManagementItems, ...extraManagementItems];

const profileManagementItems: Record<MenuProfile, MenuItem[]> = {
  admin: managementItems,
  implementation: [
    { id: 'reports', label: 'Relatórios', icon: FileText },
    { id: 'training', label: 'Treinamentos', icon: GraduationCap },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
  ],
  support: [],
  development: [],
  customer_success: [],
  financial: [],
  client: [],
  limited: [],
};

// Sessões fixas de navegação (headers/grupos visuais)
// Observação: os IDs das sessões NÃO devem colidir com SECTION_IDS (pois SECTION_IDS são páginas clicáveis/navegação).
const profileDomains: Record<MenuProfile, MenuItem[]> = {
  admin: [
    { id: 'session-operations', label: 'Operação', icon: Activity, children: implementationItems },
    { id: 'session-support', label: 'Suporte', icon: Headphones, children: supportItems },
    { id: 'session-development', label: 'Desenvolvimento', icon: Layers3, children: developmentItems },
    { id: 'session-customer-success', label: 'Pós-venda', icon: MonitorSmartphone, children: customerSuccessItems },
    { id: 'session-financial', label: 'Financeiro', icon: DollarSign, children: financialItems },
  ],
  implementation: [
    { id: 'session-operations', label: 'Operação', icon: Activity, children: implementationItems },
  ],
  support: [
    { id: 'session-support', label: 'Suporte', icon: Headphones, children: supportItems },
  ],
  development: [
    { id: 'session-development', label: 'Desenvolvimento', icon: Layers3, children: developmentItems },
  ],
  customer_success: [
    { id: 'session-customer-success', label: 'Pós-venda', icon: MonitorSmartphone, children: customerSuccessItems },
  ],
  financial: [
    { id: 'session-financial', label: 'Financeiro', icon: DollarSign, children: financialItems },
  ],
  client: [
    {
      id: 'session-client-portal',
      label: 'Portal do Cliente',
      icon: MonitorSmartphone,
      children: [
          { id: 'portal', label: 'Portal do Cliente', icon: MonitorSmartphone },

      ],
    },
  ],
  limited: [
    {
      id: 'session-operations',
      label: 'Implantação',
      icon: Activity,
      children: [
        { id: 'tasks', label: 'Minhas Tarefas', icon: CheckSquare },
        { id: 'training', label: 'Treinamentos', icon: GraduationCap },
      ],
    },
  ],
};


const getDashboardItem = (profile: MenuProfile): MenuItem | null =>
  profile === 'admin' || profile === 'implementation'
    ? { id: 'dashboard', label: 'Dashboard', icon: BarChart3 }
    : null;

export const getMenuItemsForRole = (userRole: UserRole | string): MenuItem[] => {
  const profile = normalizeProfile(userRole);
  const roleItems = (profileManagementItems[profile] ?? []).filter((item) =>
    canAccessSection(userRole, item.id)
  );
  const domainItems = (profileDomains[profile] ?? []).map((group) => ({
    ...group,
    children: group.children?.filter((item) => canAccessSection(userRole, item.id)),
  })).filter((group) =>
    group.children?.length || (isSectionId(group.id) && canAccessSection(userRole, group.id))
  );
  if (['project_manager','gestor','gerente','pmo'].includes(String(userRole).toLowerCase()) && canAccessSection(userRole, 'support')) {
    domainItems.push({id:'session-support',label:'Suporte',icon:Headphones,children:supportItems});
  }
  const dashboardItem = getDashboardItem(profile);

  const baseItems: MenuItem[] = dashboardItem ? [dashboardItem, ...domainItems] : [...domainItems];

  if (roleItems.length) {
    baseItems.push({
      id: 'management',
      label: 'Gestão',
      icon: Settings,
      children: roleItems,
    });
  }

  if (profile === 'admin') {
    baseItems.push({
      id: 'tools',
      label: 'Ferramentas',
      icon: Zap,
      children: toolsItems,
    });
  }

  return baseItems;
};

export const canAccessTenantSection = (
  sectionId: SectionId,
  tenantPermissions?: string[] | null
): boolean => {
  if (!tenantPermissions?.length) {
    return true;
  }

  // Permissão 'all' concede acesso a todas as seções
  if (tenantPermissions.includes('all')) {
    return true;
  }

  const requiredPermissions = TENANT_SECTION_PERMISSIONS[sectionId];
  if (!requiredPermissions?.length) {
    return true;
  }

  return requiredPermissions.some((permission) => tenantPermissions.includes(permission));
};

const filterMenuItemsByTenant = (items: MenuItem[], tenantPermissions?: string[] | null): MenuItem[] =>
  items
    .map((item) => {
      if (item.children?.length) {
        const children = filterMenuItemsByTenant(item.children, tenantPermissions);
        return children.length ? { ...item, children } : null;
      }

      // Grupos/headers de sidebar (ex.: Implantação/Suporte/...) não são SectionId.
      if (!isSectionId(item.id)) {
        return item;
      }

      return canAccessTenantSection(item.id, tenantPermissions) ? item : null;
    })
    .filter((item): item is MenuItem => Boolean(item));

export const getMenuItemsForTenant = (
  userRole: UserRole | string,
  tenantPermissions?: string[] | null
): MenuItem[] => filterMenuItemsByTenant(getMenuItemsForRole(userRole), tenantPermissions);

const findFirstSectionId = (items: MenuItem[]): SectionId | null => {
  for (const item of items) {
    if (isSectionId(item.id)) {
      return item.id;
    }

    if (item.children?.length) {
      const childSection = findFirstSectionId(item.children);
      if (childSection) {
        return childSection;
      }
    }
  }

  return null;
};

export const getDefaultSectionForTenant = (
  userRole: UserRole | string,
  tenantPermissions?: string[] | null
): SectionId => findFirstSectionId(getMenuItemsForTenant(userRole, tenantPermissions)) ?? 'dashboard';
