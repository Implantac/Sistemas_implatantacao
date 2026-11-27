import React, { lazy, Suspense, useEffect, useState } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { DataProvider } from './contexts/DataContext';
import { ToastProvider } from './contexts/ToastContext';
import { DashboardMetricsPanel } from './modules/dashboard/components/DashboardMetricsPanel';
import { ClientsListPanel } from './modules/dashboard/components/ClientsListPanel';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LoadingSpinner } from './components/common/LoadingSpinner';
import { DataAvailabilityNotice } from './components/common/DataAvailabilityNotice';
import { TenantAccessGate } from './components/platform/TenantAccessGate';
import {
  canAccessTenantSection,
  getDefaultSectionForTenant,
  isSectionId,
  type SectionId,
} from './components/layout/menu.config';
import type { User } from './types';
import { useAuth } from './contexts/AuthContext';
import { canAccessSection } from './utils/permissions';
import { useTenantAccess } from './hooks/useTenantAccess';
import { AppLayout } from './layouts/AppLayout';
import { AuthLayout } from './layouts/AuthLayout';

const TaskManagement = lazy(() => import('./components/tasks/TaskManagement').then((module) => ({ default: module.TaskManagement })));
const ProjectManagement = lazy(() => import('./components/projects/ProjectManagement').then((module) => ({ default: module.ProjectManagement })));
const Communication = lazy(() => import('./components/communication/Communication').then((module) => ({ default: module.Communication })));
const RiskManagement = lazy(() => import('./components/risks/RiskManagement').then((module) => ({ default: module.RiskManagement })));
const CostManagement = lazy(() => import('./components/costs/CostManagement').then((module) => ({ default: module.CostManagement })));
const Reports = lazy(() => import('./components/reports/Reports').then((module) => ({ default: module.Reports })));
const CompanyManagement = lazy(() => import('./components/companies/CompanyManagement').then((module) => ({ default: module.CompanyManagement })));
const TrainingManagement = lazy(() => import('./components/training/TrainingManagement').then((module) => ({ default: module.TrainingManagement })));
const AuditLogs = lazy(() => import('./components/audit/AuditLogs').then((module) => ({ default: module.AuditLogs })));
const FeedbackManagement = lazy(() => import('./components/feedback/FeedbackManagement').then((module) => ({ default: module.FeedbackManagement })));
const UserManagement = lazy(() => import('./components/users/UserManagement').then((module) => ({ default: module.UserManagement })));
const Analytics = lazy(() => import('./components/analytics/Analytics').then((module) => ({ default: module.Analytics })));
const Settings = lazy(() => import('./components/settings/Settings').then((module) => ({ default: module.Settings })));
const VisitBoard = lazy(() => import('./components/visits/VisitBoard'));
const AutomationCenter = lazy(() => import('./components/automation/AutomationCenter'));
const MicroAutomationCenter = lazy(() => import('./components/automation/MicroAutomationCenter').then((module) => ({ default: module.MicroAutomationCenter })));
const PerformanceMonitor = lazy(() => import('./components/performance/PerformanceMonitor'));
const AIInsights = lazy(() => import('./components/insights/AIInsights').then((module) => ({ default: module.AIInsights })));
const ActivityTimeline = lazy(() => import('./components/timeline/ActivityTimeline').then((module) => ({ default: module.ActivityTimeline })));
const TeamChat = lazy(() => import('./components/chat/TeamChat').then((module) => ({ default: module.TeamChat })));
const ImportExportWizard = lazy(() => import('./components/data/ImportExportWizard').then((module) => ({ default: module.ImportExportWizard })));
const AdvancedCharts = lazy(() => import('./components/charts/AdvancedCharts').then((module) => ({ default: module.AdvancedCharts })));
const DatabaseStatus = lazy(() => import('./components/setup/DatabaseStatus').then((module) => ({ default: module.DatabaseStatus })));
const DragDropUploader = lazy(() => import('./components/upload/DragDropUploader').then((module) => ({ default: module.DragDropUploader })));
const DashboardWidgets = lazy(() => import('./components/widgets/DashboardWidgets').then((module) => ({ default: module.DashboardWidgets })));
const OperationsDashboard = lazy(() => import('./components/platform/OperationsDashboard').then((module) => ({ default: module.OperationsDashboard })));
const ClientAccounts = lazy(() => import('./components/platform/ClientAccounts').then((module) => ({ default: module.ClientAccounts })));
const ProductCatalog = lazy(() => import('./components/platform/ProductCatalog').then((module) => ({ default: module.ProductCatalog })));
const SupportTicketQueue = lazy(() => import('./components/platform/SupportTicketQueue').then((module) => ({ default: module.SupportTicketQueue })));
const DevelopmentWorkspace = lazy(() => import('./components/platform/DevelopmentWorkspace').then((module) => ({ default: module.DevelopmentWorkspace })));
const MethodologyStudio = lazy(() => import('./components/platform/MethodologyStudio').then((module) => ({ default: module.MethodologyStudio })));
const TemplateManager = lazy(() => import('./components/platform/TemplateManager').then((module) => ({ default: module.TemplateManager })));
const AppointmentCenter = lazy(() => import('./components/platform/AppointmentCenter').then((module) => ({ default: module.AppointmentCenter })));
const TimeLogsPanel = lazy(() => import('./components/platform/TimeLogsPanel').then((module) => ({ default: module.TimeLogsPanel })));
const ClientPortalMonitor = lazy(() => import('./components/platform/ClientPortalMonitor').then((module) => ({ default: module.ClientPortalMonitor })));
const PostSalesOperations = lazy(() => import('./components/platform/PostSalesOperations').then((module) => ({ default: module.PostSalesOperations })));
const OrganizationMembers = lazy(() => import('./components/platform/OrganizationMembers').then((module) => ({ default: module.OrganizationMembers })));
const PlatformVisitCenter = lazy(() => import('./components/platform/PlatformVisitCenter').then((module) => ({ default: module.PlatformVisitCenter })));
const DocumentCenter = lazy(() => import('./components/platform/DocumentCenter').then((module) => ({ default: module.DocumentCenter })));
const IntegrationHub = lazy(() => import('./components/dashboard/IntegrationHub').then((module) => ({ default: module.IntegrationHub })));

const ACTIVE_SECTION_STORAGE_KEY = 'activeSection';
const SESSION_EXPIRED_MESSAGE = 'Sua sessao expirou. Faca login novamente.';
const AUTH_EXPIRED_EVENT = 'auth:expired';
const PATH_SECTION_MAP: Record<string, SectionId> = {
  '/pos-vendas': 'posSales',
  '/integracoes': 'integrations',
};

const SECTION_PATH_MAP: Partial<Record<SectionId, string>> = {
  posSales: '/pos-vendas',
  integrations: '/integracoes',
};

function App() {
  const { user, loading: authLoading, sessionUnavailable, retrySession, signIn, signOut } = useAuth();
  const [activeSection, setActiveSection] = useState<SectionId>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [loginNotice, setLoginNotice] = useState('');
  const { access: tenantAccess } = useTenantAccess(!!user);

  const isAuthenticated = !!user;

  useEffect(() => {
    const savedState = localStorage.getItem('sidebarState');
    if (savedState === 'collapsed') {
      setIsSidebarCollapsed(true);
    }
  }, []);

  useEffect(() => {
    const pathSection = PATH_SECTION_MAP[window.location.pathname];
    if (pathSection) {
      setActiveSection(pathSection);
      localStorage.setItem(ACTIVE_SECTION_STORAGE_KEY, pathSection);
      return;
    }
    const savedSection = localStorage.getItem(ACTIVE_SECTION_STORAGE_KEY);
    if (savedSection && isSectionId(savedSection)) {
      setActiveSection(savedSection);
    }
  }, []);

  useEffect(() => {
    const handleAuthExpired = (event: Event) => {
      const customEvent = event as CustomEvent<{ reason?: string }>;
      setLoginNotice(customEvent.detail?.reason || SESSION_EXPIRED_MESSAGE);
      setActiveSection('dashboard');
      localStorage.removeItem(ACTIVE_SECTION_STORAGE_KEY);
      void signOut();
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired as EventListener);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired as EventListener);
  }, [signOut]);

  const toggleSidebarCollapse = () => {
    const newState = !isSidebarCollapsed;
    setIsSidebarCollapsed(newState);
    localStorage.setItem('sidebarState', newState ? 'collapsed' : 'expanded');
  };

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 992) {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!isSidebarOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isSidebarOpen]);

  const handleLogout = async () => {
    try {
      await signOut();
    } catch {
      // ignore
    }
    setLoginNotice('');
    setActiveSection('dashboard');
    localStorage.removeItem(ACTIVE_SECTION_STORAGE_KEY);
  };

  const handleSectionChange = (section: SectionId) => {
    const hasLegacyAccess = canAccessSection(user?.role, section);

    // Evita fallback prematuro para dashboard enquanto o tenantAccess ainda não terminou de carregar.
    const tenantPermissions = tenantAccess?.permissions;
    const tenantReady = Array.isArray(tenantPermissions);
    const hasTenantSectionAccess = tenantReady
      ? canAccessTenantSection(section, tenantPermissions)
      : true;

    if (!hasLegacyAccess || !hasTenantSectionAccess) {
      const fallbackSection = getDefaultSectionForTenant(
        (user?.role as User['role']) || 'trainee',
        tenantReady ? tenantPermissions : undefined
      );
      setActiveSection(fallbackSection);
      localStorage.setItem(ACTIVE_SECTION_STORAGE_KEY, fallbackSection);
      setIsSidebarOpen(false);
      return;
    }

    setActiveSection(section);
    localStorage.setItem(ACTIVE_SECTION_STORAGE_KEY, section);
    const nextPath = SECTION_PATH_MAP[section];
    if (nextPath && window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    } else if (!nextPath && PATH_SECTION_MAP[window.location.pathname]) {
      window.history.pushState(null, '', '/');
    }
    setIsSidebarOpen(false);
  };

  useEffect(() => {
    const tenantPermissions = tenantAccess?.permissions;
    const tenantReady = Array.isArray(tenantPermissions);

    if (!canAccessSection(user?.role, activeSection)) {
      const fallbackSection = getDefaultSectionForTenant(
        (user?.role as User['role']) || 'trainee',
        tenantReady ? tenantPermissions : undefined
      );
      setActiveSection(fallbackSection);
      localStorage.setItem(ACTIVE_SECTION_STORAGE_KEY, fallbackSection);
      return;
    }

    // Enquanto tenantAccess não está pronto, não derruba navegação por permissão do tenant.
    if (!tenantReady) return;

    if (!canAccessTenantSection(activeSection, tenantPermissions)) {
      const fallbackSection = getDefaultSectionForTenant(
        (user?.role as User['role']) || 'trainee',
        tenantPermissions
      );
      setActiveSection(fallbackSection);
      localStorage.setItem(ACTIVE_SECTION_STORAGE_KEY, fallbackSection);
    }
  }, [activeSection, user?.role, tenantAccess?.permissions]);


  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Carregando..." />
      </div>
    );
  }

  if (sessionUnavailable && !isAuthenticated) {
    return <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <div role="alert" className="w-full max-w-lg rounded-xl border border-amber-400 bg-white p-6 shadow">
        <h1 className="text-lg font-semibold">Não foi possível verificar sua sessão</h1>
        <p className="mt-2 text-sm">O serviço pode estar indisponível. Seus dados não serão exibidos até a identidade ser confirmada.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className="rounded bg-blue-700 px-4 py-2 text-white" onClick={() => void retrySession()}>Tentar novamente</button>
          <button type="button" className="rounded border px-4 py-2" onClick={() => void signOut()}>Sair e usar outra conta</button>
        </div>
      </div>
    </div>;
  }

  if (!isAuthenticated) {
    return (
      <ThemeProvider>
        <ToastProvider>
          <ErrorBoundary>
            <AuthLayout notice={loginNotice} />
          </ErrorBoundary>
        </ToastProvider>
      </ThemeProvider>
    );
  }

  const sectionComponentMap: Record<SectionId, JSX.Element> = {
    dashboard: <div className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-amber-900" role="status">
      <h1 className="text-xl font-bold">Dashboard temporariamente indisponível</h1>
      <p className="mt-2">Indicadores demonstrativos foram retirados para evitar interpretações incorretas. Consulte a Central de Implantação para os indicadores disponíveis.</p>
    </div>,
    operations: (
      <TenantAccessGate permission="dashboard:view" title="Acesso restrito" description="Seu papel no tenant nao permite acessar o dashboard SaaS.">
        <OperationsDashboard />
      </TenantAccessGate>
    ),
    clients: (
      <TenantAccessGate permission="clients:view" title="Acesso restrito" description="Seu papel no tenant nao permite visualizar clientes SaaS.">
        <ClientAccounts />
      </TenantAccessGate>
    ),
    products: (
      <TenantAccessGate permission="products:view" title="Acesso restrito" description="Seu papel no tenant nao permite acessar produtos.">
        <ProductCatalog />
      </TenantAccessGate>
    ),
    support: (
      <TenantAccessGate permission="support:view" title="Acesso restrito" description="Seu papel no tenant nao permite acessar suporte.">
        <SupportTicketQueue />
      </TenantAccessGate>
    ),
    development: (
      <TenantAccessGate permission="products:view" title="Acesso restrito" description="Seu papel no tenant nao permite acessar desenvolvimento.">
        <DevelopmentWorkspace />
      </TenantAccessGate>
    ),
    methodologies: (
      <TenantAccessGate permission="methodologies:view" title="Acesso restrito" description="Seu papel no tenant nao permite acessar metodologias.">
        <MethodologyStudio />
      </TenantAccessGate>
    ),
    templates: (
      <TenantAccessGate permission="templates:view" title="Acesso restrito" description="Seu papel no tenant nao permite acessar templates.">
        <TemplateManager />
      </TenantAccessGate>
    ),
    documents: (
      <TenantAccessGate permission="documents:view" title="Acesso restrito" description="Seu papel no tenant nao permite acessar documentos.">
        <DocumentCenter />
      </TenantAccessGate>
    ),
    projects: <ProjectManagement userRole={(user?.role as User['role']) || 'trainee'} />,
    tasks: <TaskManagement />,
    appointments: (
      <TenantAccessGate permission="appointments:view" title="Acesso restrito" description="Seu papel no tenant nao permite acessar agenda.">
        <AppointmentCenter />
      </TenantAccessGate>
    ),
    timeLogs: (
      <TenantAccessGate permission="time_logs:view" title="Acesso restrito" description="Seu papel no tenant nao permite acessar horas.">
        <TimeLogsPanel />
      </TenantAccessGate>
    ),
    portal: (
      <TenantAccessGate permission="portal:view" title="Acesso restrito" description="Seu papel no tenant nao permite acessar o portal do cliente.">
        <ClientPortalMonitor />
      </TenantAccessGate>
    ),
    posSales: <PostSalesOperations />,
    visits: user?.organizationId
      ? (
        <TenantAccessGate permission="appointments:view" title="Acesso restrito" description="Seu papel no tenant nao permite acessar visitas.">
          <PlatformVisitCenter />
        </TenantAccessGate>
      )
      : <VisitBoard />,
    communication: <Communication />,
    timeline: <ActivityTimeline activities={[]} />,
    chat: <TeamChat currentUserId={user?.id || 'user-1'} currentUserName={user?.name || 'Usuario'} />,
    risks: <RiskManagement />,
    costs: <CostManagement />,
    reports: <Reports userRole={(user?.role as User['role']) || 'trainee'} />,
    companies: <CompanyManagement userRole={(user?.role as User['role']) || 'trainee'} />,
    users: user?.organizationId
      ? <OrganizationMembers />
      : <UserManagement userRole={(user?.role as User['role']) || 'trainee'} />,
    training: <TrainingManagement />,
    audit: <AuditLogs />,
    feedback: <FeedbackManagement />,
    analytics: <Analytics userRole={(user?.role as User['role']) || 'trainee'} />,
    automation: <AutomationCenter />,
    microAutomation: <MicroAutomationCenter />,
    performance: <PerformanceMonitor />,
    insights: <AIInsights />,
    data: <ImportExportWizard />,
    charts: <AdvancedCharts title="Graficos Avancados" data={[]} type="bar" />,
    setup: <DatabaseStatus />,
    upload: <DragDropUploader />,
    widgets: <DashboardWidgets />,
    integrations: <IntegrationHub />,
    settings: <Settings />,
  };

  return (
    <ThemeProvider>
      <ToastProvider>
        <DataProvider>
          <ErrorBoundary>
            <AppLayout
              user={user}
              activeSection={activeSection}
              isSidebarOpen={isSidebarOpen}
              isSidebarCollapsed={isSidebarCollapsed}
              onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)}
              onLogout={handleLogout}
              onToggleSidebarCollapse={toggleSidebarCollapse}
              onSectionChange={handleSectionChange}
              tenantPermissions={tenantAccess?.permissions}
            >
              <DataAvailabilityNotice />
              {sectionComponentMap[activeSection]}
            </AppLayout>
          </ErrorBoundary>
        </DataProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
