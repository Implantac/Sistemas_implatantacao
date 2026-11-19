import React, { useState, useEffect } from 'react';
import { TrendingUp, BarChart3, PieChart, Activity, Target, Zap, Users, DollarSign } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { formatCurrency, toNumber } from '../../utils/formatters';

export const AdvancedAnalytics: React.FC = () => {
  const { projects, tasks, risks } = useData();
  const [timeRange, setTimeRange] = useState('30days');
  const [selectedChart, setSelectedChart] = useState('overview');
  const [realTimeMetrics, setRealTimeMetrics] = useState({
    activeUsers: 24,
    systemLoad: 67,
    responseTime: 1.2,
    throughput: 156
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setRealTimeMetrics(prev => ({
        activeUsers: Math.max(15, Math.min(50, prev.activeUsers + (Math.random() - 0.5) * 4)),
        systemLoad: Math.max(30, Math.min(90, prev.systemLoad + (Math.random() - 0.5) * 10)),
        responseTime: Math.max(0.5, Math.min(3.0, prev.responseTime + (Math.random() - 0.5) * 0.3)),
        throughput: Math.max(100, Math.min(300, prev.throughput + (Math.random() - 0.5) * 20))
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const calculateMetrics = () => {
    const totalProjects = projects.length;
    const activeProjects = projects.filter(p => p.status === 'in_progress').length;
    const completedProjects = projects.filter(p => p.status === 'completed').length;
    const delayedProjects = projects.filter(p => p.status === 'delayed').length;
    
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const overdueTasks = tasks.filter(t => new Date(t.dueDate) < new Date() && t.status !== 'completed').length;
    
    const totalBudget = projects.reduce((sum, p) => sum + toNumber(p.budget), 0);
    const totalSpent = projects.reduce((sum, p) => sum + toNumber(p.spent), 0);
    const budgetUtilization = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
    
    const criticalRisks = risks.filter(r => r.level === 'critical').length;
    const highRisks = risks.filter(r => r.level === 'high').length;
    
    return {
      projectMetrics: {
        total: totalProjects,
        active: activeProjects,
        completed: completedProjects,
        delayed: delayedProjects,
        completionRate: (completedProjects / totalProjects) * 100
      },
      taskMetrics: {
        total: totalTasks,
        completed: completedTasks,
        overdue: overdueTasks,
        completionRate: (completedTasks / totalTasks) * 100
      },
      financialMetrics: {
        totalBudget,
        totalSpent,
        remaining: totalBudget - totalSpent,
        utilization: budgetUtilization
      },
      riskMetrics: {
        critical: criticalRisks,
        high: highRisks,
        total: risks.length
      }
    };
  };

  const metrics = calculateMetrics();

  const chartTypes = [
    { id: 'overview', label: 'Visão Geral', icon: BarChart3 },
    { id: 'projects', label: 'Projetos', icon: Target },
    { id: 'financial', label: 'Financeiro', icon: DollarSign },
    { id: 'performance', label: 'Performance', icon: Activity }
  ];

  const renderOverviewChart = () => (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-6 rounded-xl border border-blue-200/50 dark:border-blue-700/50">
        <div className="text-center">
          <div className="text-3xl font-bold text-blue-900 dark:text-blue-100 mb-2">
            {metrics.projectMetrics.completionRate.toFixed(1)}%
          </div>
          <div className="text-sm text-blue-700 dark:text-blue-300 font-medium">Taxa de Conclusão</div>
        </div>
      </div>
      
      <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-6 rounded-xl border border-green-200/50 dark:border-green-700/50">
        <div className="text-center">
          <div className="text-3xl font-bold text-green-900 dark:text-green-100 mb-2">
            {metrics.financialMetrics.utilization.toFixed(1)}%
          </div>
          <div className="text-sm text-green-700 dark:text-green-300 font-medium">Utilização Orçamento</div>
        </div>
      </div>
      
      <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 p-6 rounded-xl border border-purple-200/50 dark:border-purple-700/50">
        <div className="text-center">
          <div className="text-3xl font-bold text-purple-900 dark:text-purple-100 mb-2">
            {realTimeMetrics.activeUsers}
          </div>
          <div className="text-sm text-purple-700 dark:text-purple-300 font-medium">Usuários Online</div>
        </div>
      </div>
      
      <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 p-6 rounded-xl border border-orange-200/50 dark:border-orange-700/50">
        <div className="text-center">
          <div className="text-3xl font-bold text-orange-900 dark:text-orange-100 mb-2">
            {realTimeMetrics.responseTime.toFixed(1)}s
          </div>
          <div className="text-sm text-orange-700 dark:text-orange-300 font-medium">Tempo Resposta</div>
        </div>
      </div>
    </div>
  );

  const renderProjectsChart = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
          <h4 className="text-lg font-semibold text-primary dark:text-white mb-4">Status dos Projetos</h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-300">Em Andamento</span>
              <div className="flex items-center space-x-2">
                <div className="w-20 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                  <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${(metrics.projectMetrics.active / metrics.projectMetrics.total) * 100}%` }}></div>
                </div>
                <span className="text-sm font-bold text-primary dark:text-white">{metrics.projectMetrics.active}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-300">Concluídos</span>
              <div className="flex items-center space-x-2">
                <div className="w-20 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                  <div className="bg-green-500 h-2 rounded-full" style={{ width: `${(metrics.projectMetrics.completed / metrics.projectMetrics.total) * 100}%` }}></div>
                </div>
                <span className="text-sm font-bold text-primary dark:text-white">{metrics.projectMetrics.completed}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-300">Atrasados</span>
              <div className="flex items-center space-x-2">
                <div className="w-20 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                  <div className="bg-red-500 h-2 rounded-full" style={{ width: `${(metrics.projectMetrics.delayed / metrics.projectMetrics.total) * 100}%` }}></div>
                </div>
                <span className="text-sm font-bold text-primary dark:text-white">{metrics.projectMetrics.delayed}</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
          <h4 className="text-lg font-semibold text-primary dark:text-white mb-4">Performance de Tarefas</h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-300">Taxa de Conclusão</span>
              <span className="text-lg font-bold text-green-600">{metrics.taskMetrics.completionRate.toFixed(1)}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-300">Tarefas Atrasadas</span>
              <span className="text-lg font-bold text-red-600">{metrics.taskMetrics.overdue}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-300">Total Concluídas</span>
              <span className="text-lg font-bold text-blue-600">{metrics.taskMetrics.completed}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderFinancialChart = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-6 rounded-xl border border-green-200/50 dark:border-green-700/50 text-center">
        <DollarSign size={32} className="text-green-600 mx-auto mb-3" />
        <div className="text-2xl font-bold text-green-900 dark:text-green-100 mb-1">
          {formatCurrency(metrics.financialMetrics.totalBudget)}
        </div>
        <div className="text-sm text-green-700 dark:text-green-300 font-medium">Orçamento Total</div>
      </div>
      
      <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 p-6 rounded-xl border border-orange-200/50 dark:border-orange-700/50 text-center">
        <Activity size={32} className="text-orange-600 mx-auto mb-3" />
        <div className="text-2xl font-bold text-orange-900 dark:text-orange-100 mb-1">
          {formatCurrency(metrics.financialMetrics.totalSpent)}
        </div>
        <div className="text-sm text-orange-700 dark:text-orange-300 font-medium">Valor Gasto</div>
      </div>
      
      <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-6 rounded-xl border border-blue-200/50 dark:border-blue-700/50 text-center">
        <Target size={32} className="text-blue-600 mx-auto mb-3" />
        <div className="text-2xl font-bold text-blue-900 dark:text-blue-100 mb-1">
          {formatCurrency(metrics.financialMetrics.remaining)}
        </div>
        <div className="text-sm text-blue-700 dark:text-blue-300 font-medium">Saldo Restante</div>
      </div>
    </div>
  );

  const renderPerformanceChart = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
        <h4 className="text-lg font-semibold text-primary dark:text-white mb-4">Métricas do Sistema</h4>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-600 dark:text-gray-300">Carga do Sistema</span>
              <span className="font-bold text-primary dark:text-white">{realTimeMetrics.systemLoad.toFixed(0)}%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3">
              <div 
                className={`h-3 rounded-full transition-all duration-500 ${
                  realTimeMetrics.systemLoad > 80 ? 'bg-red-500' : 
                  realTimeMetrics.systemLoad > 60 ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ width: `${realTimeMetrics.systemLoad}%` }}
              />
            </div>
          </div>
          
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-600 dark:text-gray-300">Throughput</span>
              <span className="font-bold text-primary dark:text-white">{realTimeMetrics.throughput.toFixed(0)} req/min</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3">
              <div 
                className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-500"
                style={{ width: `${(realTimeMetrics.throughput / 300) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>
      
      <div className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
        <h4 className="text-lg font-semibold text-primary dark:text-white mb-4">Indicadores de Qualidade</h4>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <div className="text-xl font-bold text-green-900 dark:text-green-100">99.2%</div>
            <div className="text-xs text-green-700 dark:text-green-300">Uptime</div>
          </div>
          <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <div className="text-xl font-bold text-blue-900 dark:text-blue-100">4.8/5</div>
            <div className="text-xs text-blue-700 dark:text-blue-300">Satisfação</div>
          </div>
          <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
            <div className="text-xl font-bold text-purple-900 dark:text-purple-100">98.5%</div>
            <div className="text-xs text-purple-700 dark:text-purple-300">SLA</div>
          </div>
          <div className="text-center p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
            <div className="text-xl font-bold text-orange-900 dark:text-orange-100">2.1s</div>
            <div className="text-xs text-orange-700 dark:text-orange-300">Resposta</div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderChart = () => {
    switch (selectedChart) {
      case 'projects':
        return renderProjectsChart();
      case 'financial':
        return renderFinancialChart();
      case 'performance':
        return renderPerformanceChart();
      default:
        return renderOverviewChart();
    }
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 space-y-4 lg:space-y-0">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-accent to-accent-dark rounded-2xl shadow-lg">
            <BarChart3 className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Analytics Avançado
          </h3>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="24h">Últimas 24h</option>
            <option value="7days">Últimos 7 dias</option>
            <option value="30days">Últimos 30 dias</option>
            <option value="90days">Últimos 90 dias</option>
          </select>
          
          <div className="flex items-center space-x-2">
            {chartTypes.map((chart) => {
              const Icon = chart.icon;
              return (
                <button
                  key={chart.id}
                  onClick={() => setSelectedChart(chart.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-300 ${
                    selectedChart === chart.id
                      ? 'bg-accent text-white shadow-lg'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  <Icon size={16} />
                  <span className="text-sm font-medium hidden sm:inline">{chart.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {renderChart()}
    </div>
  );
};
