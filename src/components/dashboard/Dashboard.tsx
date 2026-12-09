import React, { lazy, Suspense, useEffect, useState } from 'react';
import { StatsCard } from './StatsCard';
import { ProjectOverview } from './ProjectOverview';
import { TasksSummary } from './TasksSummary';
import { RisksSummary } from './RisksSummary';
import { RecentActivity } from './RecentActivity';
import { QuickActions } from './QuickActions';
import { TeamProductivity } from './TeamProductivity';
import { Folder, SquareCheck as CheckSquare, TriangleAlert as AlertTriangle, TrendingUp, RefreshCw, Activity, ChartBar as BarChart3, Users, Zap, Settings, Shield, FileText, Crown } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';
import type { AppUserRole } from '../../utils/userRoles';
import { DashboardMetricsPanel } from '../../modules/dashboard/components/DashboardMetricsPanel';
import { ClientsListPanel } from '../../modules/dashboard/components/ClientsListPanel';
import { useTenantAccess } from '../../hooks/useTenantAccess';
import { useRealTimeData } from '../../hooks/useRealTimeData';
import { canViewProjectFinancials } from '../../utils/permissions';
import { toNumber } from '../../utils/formatters';

const AdvancedAnalytics = lazy(() => import('./AdvancedAnalytics').then((module) => ({ default: module.AdvancedAnalytics })));
const RealTimeMonitor = lazy(() => import('./RealTimeMonitor').then((module) => ({ default: module.RealTimeMonitor })));
const SystemHealth = lazy(() => import('./SystemHealth').then((module) => ({ default: module.SystemHealth })));
const KanbanBoard = lazy(() => import('./KanbanBoard').then((module) => ({ default: module.KanbanBoard })));
const Calendar = lazy(() => import('./Calendar').then((module) => ({ default: module.Calendar })));
const TimeTracking = lazy(() => import('./TimeTracking').then((module) => ({ default: module.TimeTracking })));
const DocumentManager = lazy(() => import('./DocumentManager').then((module) => ({ default: module.DocumentManager })));
const WorkflowAutomation = lazy(() => import('./WorkflowAutomation').then((module) => ({ default: module.WorkflowAutomation })));
const IntegrationHub = lazy(() => import('./IntegrationHub').then((module) => ({ default: module.IntegrationHub })));
const AIInsights = lazy(() => import('./AIInsights').then((module) => ({ default: module.AIInsights })));
const PredictiveAnalytics = lazy(() => import('./PredictiveAnalytics').then((module) => ({ default: module.PredictiveAnalytics })));
const BusinessIntelligence = lazy(() => import('./BusinessIntelligence').then((module) => ({ default: module.BusinessIntelligence })));
const ComplianceMonitor = lazy(() => import('./ComplianceMonitor').then((module) => ({ default: module.ComplianceMonitor })));
const ResourceOptimization = lazy(() => import('./ResourceOptimization').then((module) => ({ default: module.ResourceOptimization })));
const ExecutiveSummary = lazy(() => import('./ExecutiveSummary').then((module) => ({ default: module.ExecutiveSummary })));
const ExecutiveRadar = lazy(() => import('./ExecutiveRadar').then((module) => ({ default: module.ExecutiveRadar })));
const StrategicPlanning = lazy(() => import('./StrategicPlanning').then((module) => ({ default: module.StrategicPlanning })));
const PerformanceMetrics = lazy(() => import('./PerformanceMetrics').then((module) => ({ default: module.PerformanceMetrics })));
const AdvancedReporting = lazy(() => import('./AdvancedReporting').then((module) => ({ default: module.AdvancedReporting })));
const SecurityCenter = lazy(() => import('./SecurityCenter').then((module) => ({ default: module.SecurityCenter })));
const DataVisualization = lazy(() => import('./DataVisualization').then((module) => ({ default: module.DataVisualization })));
const AdvancedSearch = lazy(() => import('./AdvancedSearch').then((module) => ({ default: module.AdvancedSearch })));
const GlobalCommandCenter = lazy(() => import('./GlobalCommandCenter').then((module) => ({ default: module.GlobalCommandCenter })));
const ExecutiveInsights = lazy(() => import('./ExecutiveInsights').then((module) => ({ default: module.ExecutiveInsights })));
const MarketIntelligence = lazy(() => import('./MarketIntelligence').then((module) => ({ default: module.MarketIntelligence })));
const AdvancedDashboard = lazy(() => import('./AdvancedDashboard').then((module) => ({ default: module.AdvancedDashboard })));
const EnterpriseFeatures = lazy(() => import('./EnterpriseFeatures').then((module) => ({ default: module.EnterpriseFeatures })));
const EnhancedDashboard = lazy(() => import('./EnhancedDashboard').then((module) => ({ default: module.EnhancedDashboard })));
const AIAssistant = lazy(() => import('./AIAssistant').then((module) => ({ default: module.AIAssistant })));
const AdvancedMetrics = lazy(() => import('./AdvancedMetrics').then((module) => ({ default: module.AdvancedMetrics })));
const SmartAlerts = lazy(() => import('./SmartAlerts').then((module) => ({ default: module.SmartAlerts })));
const SystemSettings = lazy(() => import('../settings/SystemSettings'));
const AutomationCenter = lazy(() => import('../automation/AutomationCenter'));
const PerformanceMonitor = lazy(() => import('../performance/PerformanceMonitor'));
const AuditLogs = lazy(() => import('../audit/AuditLogs').then((module) => ({ default: module.AuditLogs })));
const UserManagement = lazy(() => import('../users/UserManagement').then((module) => ({ default: module.UserManagement })));

interface DashboardProps {
  userRole?: AppUserRole;
}

export const Dashboard: React.FC<DashboardProps> = ({ userRole = 'trainee' }) => {
  const { showSuccess, showInfo } = useToast();
  const { projects, tasks, risks } = useData();
  const { metrics: realTimeData, isConnected, healthStatus } = useRealTimeData();
  const { access: tenantAccess, loading: _tenantLoading } = useTenantAccess();
  const activeOrganization = (tenantAccess as any)?.activeOrganization;
  const canSeeProjectFinancials = canViewProjectFinancials(userRole);
  const [refreshing, setRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState('7days');
  const [selectedMetric, setSelectedMetric] = useState('all');
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [dashboardMode, setDashboardMode] = useState<'standard' | 'enhanced' | 'executive'>(
    canSeeProjectFinancials ? 'enhanced' : 'standard'
  );
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const sectionFallback = (
    <div className="min-h-[160px] rounded-2xl border border-gray-200/50 bg-white/60 p-6 text-sm text-gray-500 dark:border-gray-700/50 dark:bg-gray-800/60 dark:text-gray-400">
      Carregando modulo...
    </div>
  );

  useEffect(() => {
    if (!canSeeProjectFinancials && dashboardMode !== 'standard') {
      setDashboardMode('standard');
    }
  }, [canSeeProjectFinancials, dashboardMode]);

  useEffect(() => {
    if (!canSeeProjectFinancials && activeTab === 'projects') {
      setActiveTab('overview');
    }
  }, [canSeeProjectFinancials, activeTab]);

  const tabs = [
    { id: 'overview', label: 'Visão Geral', icon: BarChart3 },
    ...(canSeeProjectFinancials ? [{ id: 'projects', label: 'Projetos', icon: Folder }] : []),
    { id: 'tasks', label: 'Tarefas', icon: CheckSquare },
    { id: 'risks', label: 'Riscos', icon: AlertTriangle },
    { id: 'security', label: 'Segurança', icon: Shield },
    { id: 'audit', label: 'Auditoria', icon: FileText },
    { id: 'users', label: 'Usuários', icon: Users },
    { id: 'automation', label: 'Automação', icon: Zap },
    { id: 'performance', label: 'Performance', icon: Activity },
    { id: 'settings', label: 'Configurações', icon: Settings }
  ];

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'new-project':
        showInfo('Navegação', 'Redirecionando para criação de projeto...');
        break;
      case 'new-task':
        showInfo('Navegação', 'Redirecionando para criação de tarefa...');
        break;
      case 'new-user':
        showInfo('Navegação', 'Redirecionando para gestão de usuários...');
        break;
      case 'new-company':
        showInfo('Navegação', 'Redirecionando para gestão de empresas...');
        break;
      case 'send-message':
        showInfo('Navegação', 'Redirecionando para comunicação...');
        break;
      case 'generate-report':
        showInfo('Navegação', 'Redirecionando para relatórios...');
        break;
      default:
        showInfo('Ação', `Executando: ${action}`);
        break;
    }
  };

  const handleRefreshDashboard = () => {
    setRefreshing(true);
    showInfo('Atualizando', 'Atualizando dados do dashboard...');
    setTimeout(() => {
      setRefreshing(false);
      showSuccess('Atualizado', 'Dashboard atualizado com sucesso!');
    }, 2000);
  };

  const handleAdvancedSearchResult = (result: any) => {
    setShowAdvancedSearch(false);
    showInfo('Resultado', `Abrindo ${result.type}: ${result.title}`);
  };

  // Calculate advanced metrics
  const totalBudget = projects.reduce((sum, project) => sum + toNumber(project.budget), 0);
  const totalSpent = projects.reduce((sum, project) => sum + toNumber(project.spent), 0);
  const budgetUtilization = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
  const averageProgress = projects.length > 0 ? projects.reduce((sum, project) => sum + project.progress, 0) / projects.length : 0;
  const overdueTasks = tasks.filter(task => new Date(task.dueDate) < new Date() && task.status !== 'completed').length;
  const criticalRisks = risks.filter(risk => risk.level === 'critical' && risk.status !== 'resolved').length;
  const kpis = [
    {
      title: 'Projetos Ativos',
      value: projects.filter((project) => project.status === 'in_progress').length,
      unit: '',
      trend: 'up' as const,
      change: 0,
      period: 'atual'
    },
    {
      title: 'Tarefas Concluídas',
      value: tasks.filter((task) => task.status === 'completed').length,
      unit: '',
      trend: 'up' as const,
      change: 0,
      period: 'atual'
    },
    {
      title: 'Riscos Críticos',
      value: criticalRisks,
      unit: '',
      trend: criticalRisks > 0 ? ('down' as const) : ('stable' as const),
      change: 0,
      period: 'atual'
    },
    ...(canSeeProjectFinancials ? [{
      title: 'Aderência ao Orçamento',
      value: totalBudget > 0 ? Math.max(0, Math.round(100 - budgetUtilization)) : 0,
      unit: '%',
      trend: budgetUtilization <= 100 ? ('up' as const) : ('down' as const),
      change: 0,
      target: 100,
      period: 'atual'
    }] : [])
  ];

  // Render different dashboard modes
  if (dashboardMode === 'enhanced') {
    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 space-y-4 sm:space-y-0">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            🧠 Dashboard Inteligente AI-Powered
          </h1>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm px-3 py-1 rounded-full border border-gray-200/50 dark:border-gray-700/50">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Sistema Online • IA Ativa
              </span>
            </div>
            <select
              value={dashboardMode}
              onChange={(e) => setDashboardMode(e.target.value as any)}
              className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent shadow-lg"
            >
              <option value="standard">📊 Padrão</option>
              {canSeeProjectFinancials && <option value="enhanced">🧠 Inteligente</option>}
              {canSeeProjectFinancials && <option value="executive">👑 Executivo</option>}
            </select>
          </div>
        </div>
        
        <Suspense fallback={sectionFallback}>
          <EnhancedDashboard />
          <AdvancedMetrics />
          <SmartAlerts />
          <AIAssistant />
        </Suspense>
      </div>
    );
  }

  if (dashboardMode === 'executive') {
    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 space-y-4 sm:space-y-0">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            👑 Executive Command Center
          </h1>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-gradient-to-r from-yellow-100 to-orange-100 dark:from-yellow-900/20 dark:to-orange-900/20 px-3 py-1 rounded-full border border-yellow-200/50 dark:border-yellow-700/50">
              <Crown size={16} className="text-yellow-600" />
              <span className="text-sm font-medium text-yellow-700 dark:text-yellow-300">
                Executive Level
              </span>
            </div>
            <select
              value={dashboardMode}
              onChange={(e) => setDashboardMode(e.target.value as any)}
              className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent shadow-lg"
            >
              <option value="standard">📊 Padrão</option>
              {canSeeProjectFinancials && <option value="enhanced">🧠 Inteligente</option>}
              {canSeeProjectFinancials && <option value="executive">👑 Executivo</option>}
            </select>
          </div>
        </div>
        
        <Suspense fallback={sectionFallback}>
          <ExecutiveRadar />
          <ExecutiveSummary />
          <AdvancedDashboard />
          <ExecutiveInsights />
          <MarketIntelligence />
          <AIAssistant />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Dashboard Mode Selector */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          Dashboard Padrão
        </h1>
        <select
          value={dashboardMode}
          onChange={(e) => setDashboardMode(e.target.value as any)}
          className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
        >
          <option value="standard">Padrão</option>
          {canSeeProjectFinancials && <option value="enhanced">Inteligente</option>}
          {canSeeProjectFinancials && <option value="executive">Executivo</option>}
        </select>
      </div>

      {/* Enhanced Header Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-white/90 via-blue-50/90 to-purple-50/90 dark:from-gray-800/90 dark:via-gray-700/90 dark:to-gray-800/90 backdrop-blur-xl rounded-3xl border border-gray-200/50 dark:border-gray-700/50 p-8 shadow-2xl">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-transparent to-primary/5 opacity-50"></div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-accent/10 to-transparent rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-primary/10 to-transparent rounded-full blur-2xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between space-y-6 lg:space-y-0">
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gradient-to-br from-primary via-accent to-secondary rounded-2xl flex items-center justify-center shadow-xl animate-float">
                <BarChart3 size={32} className="text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent">
                  Dashboard Executivo
                </h1>
                <p className="text-gray-600 dark:text-gray-300 text-lg font-medium">
                  Visão estratégica do sistema de implantações
                </p>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center space-x-2 bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm px-4 py-2 rounded-xl border border-gray-200/50 dark:border-gray-700/50 shadow-lg">
                <Activity size={16} className={`${isConnected ? 'text-green-500' : 'text-red-500'} animate-pulse`} />
                <span className="text-gray-600 dark:text-gray-300 font-medium">
                  Sistema {isConnected ? 'Online' : 'Offline'}
                </span>
              </div>
              <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm px-4 py-2 rounded-xl border border-gray-200/50 dark:border-gray-700/50 shadow-lg">
                <span className="text-gray-500 dark:text-gray-400">Usuários ativos: </span>
                <span className="text-gray-700 dark:text-gray-300 font-bold">{Math.round(realTimeData.activeUsers)}</span>
              </div>
              <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm px-4 py-2 rounded-xl border border-gray-200/50 dark:border-gray-700/50 shadow-lg">
                <span className="text-gray-500 dark:text-gray-400">Uptime: </span>
                <span className="text-green-600 dark:text-green-400 font-bold">{realTimeData.uptime.toFixed(1)}%</span>
              </div>
              <div className={`bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm px-4 py-2 rounded-xl border border-gray-200/50 dark:border-gray-700/50 shadow-lg ${
                healthStatus === 'critical' ? 'border-red-500' : healthStatus === 'warning' ? 'border-yellow-500' : 'border-green-500'
              }`}>
                <span className="text-gray-500 dark:text-gray-400">Status: </span>
                <span className={`font-bold ${
                  healthStatus === 'critical' ? 'text-red-600' : 
                  healthStatus === 'warning' ? 'text-yellow-600' : 'text-green-600'
                }`}>
                  {healthStatus === 'critical' ? 'Crítico' : 
                   healthStatus === 'warning' ? 'Atenção' : 'Saudável'}
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="px-4 py-2 bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent shadow-lg"
            >
              <option value="24h">Últimas 24h</option>
              <option value="7days">Últimos 7 dias</option>
              <option value="30days">Últimos 30 dias</option>
              <option value="90days">Últimos 90 dias</option>
            </select>
            
            <button
              onClick={handleRefreshDashboard}
              disabled={refreshing}
              className="btn-primary text-white px-8 py-4 rounded-2xl hover:shadow-2xl transition-all duration-300 flex items-center space-x-3 disabled:opacity-50 transform hover:scale-105 shadow-xl"
            >
              <RefreshCw size={20} className={refreshing ? 'animate-spin' : ''} />
              <span className="font-semibold">Atualizar Dashboard</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-2">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-primary to-accent text-white shadow-lg'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              <tab.icon size={16} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="min-h-[600px]">
        {activeTab === 'overview' && (
          <>
            {/* Enhanced Stats Cards with Real-time Data */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
              <StatsCard
                title="Projetos Ativos"
                value={projects.filter(p => p.status === 'in_progress').length}
                icon={Folder}
                color="blue"
                trend={{ value: 5, isPositive: true }}
                subtitle={`${projects.length} total`}
                onClick={() => showInfo('Projetos', 'Visualizando projetos ativos')}
              />
              <StatsCard
                title="Tarefas Concluídas"
                value={tasks.filter(t => t.status === 'completed').length}
                icon={CheckSquare}
                color="green"
                trend={{ value: 12, isPositive: true }}
                subtitle={`${overdueTasks} atrasadas`}
                onClick={() => showInfo('Tarefas', 'Visualizando tarefas concluídas')}
              />
              <StatsCard
                title="Riscos Críticos"
                value={criticalRisks}
                icon={AlertTriangle}
                color="red"
                trend={{ value: -2, isPositive: false }}
                subtitle={`${risks.length} total`}
                onClick={() => showInfo('Riscos', 'Visualizando riscos críticos')}
              />
              <StatsCard
                title="Progresso Médio"
                value={`${Math.round(averageProgress)}%`}
                icon={TrendingUp}
                color="purple"
                trend={{ value: 8, isPositive: true }}
                subtitle="Todos os projetos"
                onClick={() => showInfo('Progresso', 'Visualizando progresso geral')}
              />
            </div>

            {/* System Health Indicators */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-6 rounded-2xl border border-green-200/50 dark:border-green-700/50 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider">Uptime</p>
                    <p className="text-2xl font-bold text-green-900 dark:text-green-100">{realTimeData.uptime.toFixed(1)}%</p>
                  </div>
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-6 rounded-2xl border border-blue-200/50 dark:border-blue-700/50 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Usuários Online</p>
                    <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">{Math.round(realTimeData.activeUsers)}</p>
                  </div>
                  <Users size={24} className="text-blue-500" />
                </div>
              </div>

              <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20 p-6 rounded-2xl border border-yellow-200/50 dark:border-yellow-700/50 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-yellow-600 dark:text-yellow-400 uppercase tracking-wider">Carga do Sistema</p>
                    <p className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">{Math.round(realTimeData.systemLoad)}%</p>
                  </div>
                  <div className={`w-3 h-3 rounded-full ${realTimeData.systemLoad > 80 ? 'bg-red-500' : realTimeData.systemLoad > 60 ? 'bg-yellow-500' : 'bg-green-500'} animate-pulse`}></div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 p-6 rounded-2xl border border-purple-200/50 dark:border-purple-700/50 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">Tempo Resposta</p>
                    <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">{realTimeData.responseTime.toFixed(1)}s</p>
                  </div>
                  <Activity size={24} className="text-purple-500" />
                </div>
              </div>
            </div>

            {/* Advanced Analytics Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
              <div className="md:col-span-1">
                <DashboardMetricsPanel tenantAccess={tenantAccess} activeOrganization={activeOrganization} />
                <div className="mt-4" />
              </div>
              {canSeeProjectFinancials && (
                <div className="md:col-span-2">
                  <Suspense fallback={sectionFallback}>
                    <AdvancedAnalytics />
                  </Suspense>
                </div>
              )}
              <div className={canSeeProjectFinancials ? '' : 'md:col-span-3'}>
                <TeamProductivity />
              </div>
            </div>

            {/* Real-time Monitoring */}
            <div className="animate-slideInFromBottom">
              <Suspense fallback={sectionFallback}>
                <RealTimeMonitor />
              </Suspense>
            </div>

            {/* System Health Monitoring */}
            <div className="animate-slideInFromLeft">
              <Suspense fallback={sectionFallback}>
                <SystemHealth />
              </Suspense>
            </div>

            {/* Advanced Features Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 animate-slideInFromBottom">
              <Suspense fallback={sectionFallback}>
                <Calendar />
                <TimeTracking />
              </Suspense>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 animate-slideInFromLeft">
              <Suspense fallback={sectionFallback}>
                <DocumentManager />
                <WorkflowAutomation />
              </Suspense>
            </div>

            <div className="animate-slideInFromRight">
              <Suspense fallback={sectionFallback}>
                <IntegrationHub />
              </Suspense>
            </div>

            {/* Kanban Board */}
            <div className="animate-slideInFromBottom">
              <Suspense fallback={sectionFallback}>
                <KanbanBoard />
              </Suspense>
            </div>

            {/* AI and Advanced Analytics */}
            {canSeeProjectFinancials && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 animate-slideInFromTop">
                <Suspense fallback={sectionFallback}>
                  <AIInsights />
                  <PredictiveAnalytics />
                </Suspense>
              </div>
            )}

            {canSeeProjectFinancials && (
              <div className="animate-slideInFromLeft">
                <Suspense fallback={sectionFallback}>
                  <BusinessIntelligence />
                </Suspense>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 animate-slideInFromRight">
              <Suspense fallback={sectionFallback}>
                <ComplianceMonitor />
                <ResourceOptimization />
              </Suspense>
            </div>

            {/* Executive Level Components */}
            {canSeeProjectFinancials && (
              <div className="animate-slideInFromTop">
                <Suspense fallback={sectionFallback}>
                  <ExecutiveSummary />
                </Suspense>
              </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 animate-slideInFromBottom">
              <Suspense fallback={sectionFallback}>
                {canSeeProjectFinancials && <StrategicPlanning />}
                <PerformanceMetrics />
              </Suspense>
            </div>

            {/* Advanced Enterprise Features */}
            <div className="animate-slideInFromLeft">
              <Suspense fallback={sectionFallback}>
                <AdvancedReporting />
              </Suspense>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 animate-slideInFromRight">
              <Suspense fallback={sectionFallback}>
                <SecurityCenter />
                <DataVisualization />
              </Suspense>
            </div>

            {/* Advanced Executive Dashboard */}
            {canSeeProjectFinancials && (
              <div className="animate-slideInFromTop">
                <Suspense fallback={sectionFallback}>
                  <AdvancedDashboard />
                </Suspense>
              </div>
            )}

            {/* Global Command Center */}
            <div className="animate-slideInFromLeft">
              <Suspense fallback={sectionFallback}>
                <GlobalCommandCenter />
              </Suspense>
            </div>

            {/* Executive Insights */}
            <div className="animate-slideInFromRight">
              <Suspense fallback={sectionFallback}>
                <ExecutiveInsights />
              </Suspense>
            </div>

            {/* Market Intelligence */}
            <div className="animate-slideInFromBottom">
              <Suspense fallback={sectionFallback}>
                <MarketIntelligence />
              </Suspense>
            </div>

            {/* Enterprise Features Showcase */}
            <div className="animate-slideInFromBottom">
              <Suspense fallback={sectionFallback}>
                <EnterpriseFeatures />
              </Suspense>
            </div>

            {/* Main Content Grid */}
            {canSeeProjectFinancials ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 animate-slideInFromLeft">
                <ProjectOverview projects={projects} showFinancials={canSeeProjectFinancials} />
                <TasksSummary tasks={tasks} />
              </div>
            ) : (
              <div className="animate-slideInFromLeft">
                <TasksSummary tasks={tasks} />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 animate-slideInFromRight">
              <RisksSummary risks={risks} />
              <QuickActions onAction={handleQuickAction} />
            </div>

            {/* KPI Overview */}
              <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
                <div className="hidden md:block" />
                
                <ClientsListPanel tenantAccess={tenantAccess} activeOrganization={activeOrganization} limit={6} />
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  Indicadores de Performance
                </h3>
                <select
                  value={selectedMetric}
                  onChange={(e) => setSelectedMetric(e.target.value)}
                  className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
                >
                  <option value="all">Todos os KPIs</option>
                  <option value="financial">Financeiros</option>
                  <option value="operational">Operacionais</option>
                  <option value="quality">Qualidade</option>
                </select>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {kpis.map((kpi, index) => (
                  <div key={index} className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm p-6 rounded-2xl border border-gray-200/50 dark:border-gray-600/50 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">{kpi.title}</h4>
                      <div className={`w-3 h-3 rounded-full ${kpi.trend === 'up' ? 'bg-green-500' : kpi.trend === 'down' ? 'bg-red-500' : 'bg-gray-500'} animate-pulse`}></div>
                    </div>
                    
                    <div className="flex items-baseline space-x-2 mb-3">
                      <span className="text-3xl font-bold text-primary dark:text-white">
                        {typeof kpi.value === 'number' ? kpi.value.toLocaleString('pt-BR') : kpi.value}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">{kpi.unit}</span>
                    </div>

                    {kpi.change !== 0 && (
                      <div className={`flex items-center space-x-1 text-sm font-medium ${
                        kpi.trend === 'up' ? 'text-green-600' : kpi.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                      }`}>
                        <TrendingUp size={14} className={kpi.trend === 'down' ? 'rotate-180' : ''} />
                        <span>{kpi.change > 0 ? '+' : ''}{kpi.change}{kpi.unit === '%' ? 'pp' : kpi.unit}</span>
                        <span className="text-gray-500">vs. período anterior</span>
                      </div>
                    )}

                    {kpi.target && (
                      <div className="mt-4">
                        <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mb-2">
                          <span>Meta: {kpi.target}{kpi.unit}</span>
                          <span>{Math.round((kpi.value / kpi.target) * 100)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-accent to-accent-dark h-2 rounded-full transition-all duration-500 shadow-lg"
                            style={{ width: `${Math.min((kpi.value / kpi.target) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Activity with Enhanced Features */}
            <div className="animate-slideInFromBottom">
              <RecentActivity />
            </div>

            {/* Alert Summary */}
            {(overdueTasks > 0 || criticalRisks > 0) && (
              <div className="bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 border-2 border-red-200 dark:border-red-700 rounded-2xl p-6 shadow-lg animate-pulse">
                <div className="flex items-center space-x-3 mb-4">
                  <AlertTriangle size={24} className="text-red-500" />
                  <h3 className="text-lg font-bold text-red-800 dark:text-red-300">Atenção Necessária</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {overdueTasks > 0 && (
                    <div className="flex items-center space-x-2 text-sm">
                      <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                      <span className="text-orange-700 dark:text-orange-300 font-medium">
                        {overdueTasks} tarefas atrasadas
                      </span>
                    </div>
                  )}
                  {criticalRisks > 0 && (
                    <div className="flex items-center space-x-2 text-sm">
                      <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                      <span className="text-red-700 dark:text-red-300 font-medium">
                        {criticalRisks} riscos críticos
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
        {canSeeProjectFinancials && activeTab === 'projects' && (
          <ProjectOverview projects={projects} showFinancials={canSeeProjectFinancials} />
        )}
        {activeTab === 'tasks' && <TasksSummary tasks={tasks} />}
        {activeTab === 'risks' && <RisksSummary risks={risks} />}
        {activeTab === 'security' && <Suspense fallback={sectionFallback}><SecurityCenter /></Suspense>}
        {activeTab === 'audit' && <Suspense fallback={sectionFallback}><AuditLogs /></Suspense>}
        {activeTab === 'users' && <Suspense fallback={sectionFallback}><UserManagement /></Suspense>}
        {activeTab === 'automation' && <Suspense fallback={sectionFallback}><AutomationCenter /></Suspense>}
        {activeTab === 'performance' && <Suspense fallback={sectionFallback}><PerformanceMonitor /></Suspense>}
        {activeTab === 'settings' && <Suspense fallback={sectionFallback}><SystemSettings /></Suspense>}
      </div>

      {/* Advanced Search Modal */}
      {showAdvancedSearch && (
        <Suspense fallback={null}>
          <AdvancedSearch
            isOpen={showAdvancedSearch}
            onClose={() => setShowAdvancedSearch(false)}
            onResultClick={handleAdvancedSearchResult}
          />
        </Suspense>
      )}

      {/* Bulk Operations */}
      {selectedItems.length > 0 && (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 p-6 z-40 animate-slideInFromBottom">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <CheckSquare size={20} className="text-accent" />
              <span className="font-semibold text-primary dark:text-white">
                {selectedItems.length} itens selecionados
              </span>
            </div>
            <button
              onClick={() => setSelectedItems([])}
              className="text-sm text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 font-medium"
            >
              Limpar Seleção
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
