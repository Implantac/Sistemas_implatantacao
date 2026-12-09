import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Users, DollarSign, Activity, Target, Zap, Globe, Crown, Shield, Brain, Rocket } from 'lucide-react';
import { useWebSocket } from '../../hooks/useWebSocket';
import { useCommonShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useToast } from '../../contexts/ToastContext';
import { AdvancedTooltip } from '../common/AdvancedTooltip';
import { ContextMenu } from '../common/ContextMenu';
import { useRealTimeData } from '../../hooks/useRealTimeData';
import { useData } from '../../contexts/DataContext';
import { formatCurrency, toNumber } from '../../utils/formatters';

export const EnhancedDashboard: React.FC = () => {
  const { showInfo, showSuccess } = useToast();
  const { companies, projects, risks } = useData();
  const [selectedWidget, setSelectedWidget] = useState<string | null>(null);
  const [dashboardLayout, setDashboardLayout] = useState('executive');
  const [timeRange, setTimeRange] = useState('30days');
  const { metrics, isConnected, healthStatus } = useRealTimeData();

  const { lastMessage, messageHistory } = useWebSocket({
    onMessage: (message) => {
      if (message.type === 'notification') {
        showInfo('Tempo Real', message.data.message);
      }
    },
    onConnect: () => showSuccess('Conectado', 'Conexão em tempo real estabelecida'),
    onDisconnect: () => showInfo('Desconectado', 'Conexão em tempo real perdida')
  });

  useCommonShortcuts({
    onSearch: () => showInfo('Busca', 'Abrindo busca global...'),
    onNewProject: () => showInfo('Projeto', 'Criando novo projeto...'),
    onNewTask: () => showInfo('Tarefa', 'Criando nova tarefa...'),
    onRefresh: () => window.location.reload()
  });

  const contextMenuItems = [
    {
      id: 'refresh',
      label: 'Atualizar Widget',
      icon: Activity,
      action: () => showInfo('Widget', 'Atualizando widget...')
    },
    {
      id: 'configure',
      label: 'Configurar',
      icon: Target,
      action: () => showInfo('Configuração', 'Abrindo configurações...')
    },
    {
      id: 'export',
      label: 'Exportar Dados',
      icon: Globe,
      action: () => showInfo('Exportação', 'Exportando dados do widget...')
    }
  ];

  // Calculate advanced metrics
  const totalRevenue = companies.reduce((sum, c) => sum + toNumber(c.contractData?.value), 0);
  const activeProjects = projects.filter(p => p.status === 'in_progress').length;
  const completionRate = projects.length > 0 ? (projects.filter(p => p.status === 'completed').length / projects.length) * 100 : 0;
  const averageProgress = projects.length > 0 ? projects.reduce((sum, p) => sum + p.progress, 0) / projects.length : 0;
  const criticalRisks = risks.filter(r => r.level === 'critical' && r.status !== 'resolved').length;
  const teamEfficiency = 94.2;
  const clientSatisfaction = 4.6;

  const executiveWidgets = [
    {
      id: 'revenue',
      title: 'Receita Total',
      value: formatCurrency(totalRevenue),
      change: '+23.5%',
      trend: 'up',
      icon: DollarSign,
      color: 'from-green-500 to-emerald-600',
      description: 'Receita total de contratos ativos'
    },
    {
      id: 'projects',
      title: 'Taxa de Conclusão',
      value: `${completionRate.toFixed(1)}%`,
      change: '+8.3%',
      trend: 'up',
      icon: Target,
      color: 'from-blue-500 to-blue-600',
      description: 'Projetos entregues com sucesso'
    },
    {
      id: 'efficiency',
      title: 'Eficiência da Equipe',
      value: `${teamEfficiency}%`,
      change: '+5.7%',
      trend: 'up',
      icon: Users,
      color: 'from-purple-500 to-purple-600',
      description: 'Performance média da equipe'
    },
    {
      id: 'satisfaction',
      title: 'Satisfação Cliente',
      value: `${clientSatisfaction}/5`,
      change: '+0.4',
      trend: 'up',
      icon: Crown,
      color: 'from-orange-500 to-orange-600',
      description: 'Avaliação média dos clientes'
    },
    {
      id: 'risks',
      title: 'Riscos Críticos',
      value: criticalRisks.toString(),
      change: '-2',
      trend: 'down',
      icon: Shield,
      color: 'from-red-500 to-red-600',
      description: 'Riscos que requerem atenção'
    },
    {
      id: 'ai_insights',
      title: 'Insights de IA',
      value: '12',
      change: '+4',
      trend: 'up',
      icon: Brain,
      color: 'from-indigo-500 to-purple-600',
      description: 'Recomendações geradas por IA'
    }
  ];

  const systemMetrics = [
    {
      name: 'Usuários Online',
      value: Math.round(metrics.activeUsers),
      unit: 'usuários',
      status: 'healthy',
      icon: Users
    },
    {
      name: 'Carga do Sistema',
      value: Math.round(metrics.systemLoad),
      unit: '%',
      status: metrics.systemLoad > 80 ? 'critical' : metrics.systemLoad > 60 ? 'warning' : 'healthy',
      icon: Activity
    },
    {
      name: 'Tempo de Resposta',
      value: metrics.responseTime.toFixed(1),
      unit: 's',
      status: metrics.responseTime > 2 ? 'critical' : metrics.responseTime > 1.5 ? 'warning' : 'healthy',
      icon: Zap
    },
    {
      name: 'Uptime',
      value: metrics.uptime.toFixed(1),
      unit: '%',
      status: 'healthy',
      icon: Rocket
    }
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Premium Executive Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-blue-900/20 dark:to-indigo-900/20 rounded-3xl border-2 border-blue-200/50 dark:border-blue-700/50 p-8 shadow-2xl">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-purple-500/5 to-pink-500/5"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-blue-400/10 to-transparent rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-purple-400/10 to-transparent rounded-full blur-2xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between space-y-6 lg:space-y-0">
          <div className="flex items-center space-x-6">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-3xl flex items-center justify-center shadow-2xl animate-glow">
              <Crown size={40} className="text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                Executive Command Center
              </h1>
              <p className="text-gray-600 dark:text-gray-300 text-xl font-medium mt-2">
                Visão estratégica em tempo real • Sistema {isConnected ? 'Online' : 'Offline'}
              </p>
              <div className="flex items-center space-x-4 mt-3">
                <div className="flex items-center space-x-2 bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm px-3 py-1 rounded-full border border-gray-200/50 dark:border-gray-700/50">
                  <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`}></div>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {Math.round(metrics.activeUsers)} usuários ativos
                  </span>
                </div>
                <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm px-3 py-1 rounded-full border border-gray-200/50 dark:border-gray-700/50">
                  <span className="text-sm font-medium text-green-600">
                    Uptime: {metrics.uptime.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="px-6 py-3 bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm border-2 border-gray-200 dark:border-gray-600 rounded-2xl focus:ring-4 focus:ring-accent/20 focus:border-accent transition-all duration-300 shadow-lg text-lg font-semibold"
            >
              <option value="24h">Últimas 24h</option>
              <option value="7days">Últimos 7 dias</option>
              <option value="30days">Últimos 30 dias</option>
              <option value="90days">Últimos 90 dias</option>
            </select>
            
            <select
              value={dashboardLayout}
              onChange={(e) => setDashboardLayout(e.target.value)}
              className="px-6 py-3 bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm border-2 border-gray-200 dark:border-gray-600 rounded-2xl focus:ring-4 focus:ring-accent/20 focus:border-accent transition-all duration-300 shadow-lg text-lg font-semibold"
            >
              <option value="executive">Executive</option>
              <option value="operational">Operacional</option>
              <option value="analytical">Analítico</option>
            </select>
          </div>
        </div>
      </div>

      {/* Executive KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        {executiveWidgets.map((widget, index) => {
          const Icon = widget.icon;
          return (
            <ContextMenu key={widget.id} items={contextMenuItems}>
              <AdvancedTooltip content={widget.description}>
                <div
                  className={`group bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm p-6 rounded-3xl border-2 transition-all duration-500 cursor-pointer hover:scale-110 hover:shadow-3xl relative overflow-hidden ${
                    selectedWidget === widget.id 
                      ? 'border-accent shadow-3xl ring-4 ring-accent/20' 
                      : 'border-gray-200/50 dark:border-gray-700/50 hover:border-accent/30'
                  }`}
                  onClick={() => setSelectedWidget(selectedWidget === widget.id ? null : widget.id)}
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${widget.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}></div>
                  
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-4">
                      <div className={`p-4 bg-gradient-to-br ${widget.color} rounded-2xl shadow-xl animate-float`} style={{ animationDelay: `${index * 0.2}s` }}>
                        <Icon size={28} className="text-white" />
                      </div>
                      <div className={`text-lg font-bold px-3 py-1 rounded-full ${
                        widget.trend === 'up' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      } shadow-lg`}>
                        {widget.change}
                      </div>
                    </div>
                    
                    <div className="text-3xl font-bold text-primary dark:text-white mb-2">
                      {widget.value}
                    </div>
                    <div className="text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                      {widget.title}
                    </div>
                  </div>
                </div>
              </AdvancedTooltip>
            </ContextMenu>
          );
        })}
      </div>

      {/* System Health Monitor */}
      <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl p-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <div className="p-4 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl shadow-xl">
              <Activity size={32} className="text-white" />
            </div>
            <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Sistema em Tempo Real
            </h2>
          </div>
          
          <div className={`px-6 py-3 rounded-2xl font-bold text-white shadow-xl ${
            healthStatus === 'healthy' ? 'bg-green-500' :
            healthStatus === 'warning' ? 'bg-yellow-500' : 'bg-red-500'
          }`}>
            {healthStatus === 'healthy' ? 'Sistema Saudável' :
             healthStatus === 'warning' ? 'Atenção Necessária' : 'Intervenção Crítica'}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {systemMetrics.map((metric, index) => {
            const Icon = metric.icon;
            return (
              <div key={index} className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm p-6 rounded-2xl border border-gray-200/50 dark:border-gray-600/50 hover:shadow-xl transition-all duration-300 hover:scale-105">
                <div className="flex items-center justify-between mb-4">
                  <Icon size={24} className={`${
                    metric.status === 'healthy' ? 'text-green-500' :
                    metric.status === 'warning' ? 'text-yellow-500' : 'text-red-500'
                  }`} />
                  <div className={`w-3 h-3 rounded-full ${
                    metric.status === 'healthy' ? 'bg-green-500' :
                    metric.status === 'warning' ? 'bg-yellow-500' : 'bg-red-500'
                  } animate-pulse`}></div>
                </div>
                
                <div className="text-2xl font-bold text-primary dark:text-white mb-2">
                  {metric.value} <span className="text-sm text-gray-500">{metric.unit}</span>
                </div>
                <div className="text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  {metric.name}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Real-time Activity Feed */}
      {lastMessage && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-6 rounded-2xl border border-blue-200 dark:border-blue-700 animate-slideInFromTop">
          <div className="flex items-center space-x-3">
            <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
            <h3 className="font-semibold text-blue-900 dark:text-blue-100">Atualização em Tempo Real</h3>
            <span className="text-xs text-blue-600 dark:text-blue-400">
              {new Date(lastMessage.timestamp).toLocaleTimeString('pt-BR')}
            </span>
          </div>
          <p className="text-blue-800 dark:text-blue-200 mt-2 font-medium">{lastMessage.data.message}</p>
        </div>
      )}

      {/* Advanced Analytics Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Project Performance Chart */}
        <div className="xl:col-span-2 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg">
              <BarChart3 className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Performance de Projetos
            </h3>
          </div>
          
          <div className="h-64 flex items-end justify-between space-x-2 px-4">
            {projects.map((project, index) => (
              <div key={project.id} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full bg-gradient-to-t from-accent to-accent-light rounded-t-lg transition-all duration-500 hover:from-accent-dark hover:to-accent relative group"
                  style={{ height: `${project.progress}%` }}
                >
                  <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                    {project.progress}%
                  </div>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300 mt-2 text-center font-medium">
                  Projeto {index + 1}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-900/20 dark:to-emerald-800/20 p-6 rounded-2xl border border-green-200/50 dark:border-green-700/50 shadow-lg">
            <div className="text-center">
              <Target size={32} className="text-green-600 mx-auto mb-3" />
              <div className="text-3xl font-bold text-green-900 dark:text-green-100 mb-2">
                {Math.round(averageProgress)}%
              </div>
              <div className="text-green-700 dark:text-green-300 font-semibold">Progresso Médio</div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-purple-50 to-violet-100 dark:from-purple-900/20 dark:to-violet-800/20 p-6 rounded-2xl border border-purple-200/50 dark:border-purple-700/50 shadow-lg">
            <div className="text-center">
              <Users size={32} className="text-purple-600 mx-auto mb-3" />
              <div className="text-3xl font-bold text-purple-900 dark:text-purple-100 mb-2">
                {activeProjects}
              </div>
              <div className="text-purple-700 dark:text-purple-300 font-semibold">Projetos Ativos</div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-orange-50 to-amber-100 dark:from-orange-900/20 dark:to-amber-800/20 p-6 rounded-2xl border border-orange-200/50 dark:border-orange-700/50 shadow-lg">
            <div className="text-center">
              <Shield size={32} className="text-orange-600 mx-auto mb-3" />
              <div className="text-3xl font-bold text-orange-900 dark:text-orange-100 mb-2">
                {risks.length - criticalRisks}
              </div>
              <div className="text-orange-700 dark:text-orange-300 font-semibold">Riscos Mitigados</div>
            </div>
          </div>
        </div>
      </div>

      {/* Message History */}
      {messageHistory.length > 0 && (
        <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-6">
          <h3 className="text-lg font-bold text-primary dark:text-white mb-4">Atividade em Tempo Real</h3>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {messageHistory.slice(0, 10).map((message, index) => (
              <div key={index} className="flex items-center justify-between text-sm p-3 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
                <span className="text-gray-700 dark:text-gray-300 font-medium">{message.data.message}</span>
                <span className="text-gray-500 text-xs">
                  {new Date(message.timestamp).toLocaleTimeString('pt-BR')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
