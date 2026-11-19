import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Target, Users, DollarSign, Activity, Zap, Globe, Award, Shield } from 'lucide-react';
import { useRealTimeData } from '../../hooks/useRealTimeData';
import { useData } from '../../contexts/DataContext';
import { formatCurrency, toNumber } from '../../utils/formatters';

interface MetricCard {
  id: string;
  title: string;
  value: string | number;
  numericValue?: number;
  change: number;
  trend: 'up' | 'down' | 'stable';
  icon: React.ComponentType<{ size?: string | number; className?: string }>;
  color: string;
  description: string;
  target?: number;
  benchmark?: number;
}

export const AdvancedMetrics: React.FC = () => {
  const { metrics, healthStatus } = useRealTimeData();
  const { projects, companies, risks } = useData();
  const [selectedPeriod, setSelectedPeriod] = useState('current_month');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Calculate advanced business metrics
  const totalRevenue = companies.reduce((sum, c) => sum + toNumber(c.contractData?.value), 0);
  const activeProjects = projects.filter(p => p.status === 'in_progress').length;
  const completionRate = projects.length > 0 ? (projects.filter(p => p.status === 'completed').length / projects.length) * 100 : 0;
  const averageProgress = projects.length > 0 ? projects.reduce((sum, p) => sum + p.progress, 0) / projects.length : 0;
  const totalBudget = projects.reduce((sum, p) => sum + toNumber(p.budget), 0);
  const budgetUtilization = totalBudget > 0 ? (projects.reduce((sum, p) => sum + toNumber(p.spent), 0) / totalBudget) * 100 : 0;
  const teamProductivity = 94.2;
  const clientSatisfaction = 4.6;
  const riskScore = risks.filter(r => r.level === 'critical').length;

  const metricCards: MetricCard[] = [
    {
      id: 'revenue',
      title: 'Receita Recorrente',
      value: formatCurrency(totalRevenue),
      numericValue: totalRevenue,
      change: 23.5,
      trend: 'up',
      icon: DollarSign,
      color: 'from-green-500 to-emerald-600',
      description: 'Receita mensal recorrente',
      target: 2000000,
      benchmark: 1500000
    },
    {
      id: 'completion',
      title: 'Taxa de Entrega',
      value: `${completionRate.toFixed(1)}%`,
      change: 8.3,
      trend: 'up',
      icon: Target,
      color: 'from-blue-500 to-blue-600',
      description: 'Projetos entregues no prazo',
      target: 95,
      benchmark: 85
    },
    {
      id: 'productivity',
      title: 'Produtividade',
      value: `${teamProductivity}%`,
      change: 5.7,
      trend: 'up',
      icon: Zap,
      color: 'from-purple-500 to-purple-600',
      description: 'Eficiência da equipe',
      target: 95,
      benchmark: 80
    },
    {
      id: 'satisfaction',
      title: 'NPS Score',
      value: '+72',
      change: 12,
      trend: 'up',
      icon: Award,
      color: 'from-orange-500 to-orange-600',
      description: 'Net Promoter Score',
      target: 80,
      benchmark: 60
    },
    {
      id: 'utilization',
      title: 'Utilização Orçamento',
      value: `${budgetUtilization.toFixed(1)}%`,
      change: -2.1,
      trend: 'down',
      icon: Activity,
      color: 'from-indigo-500 to-indigo-600',
      description: 'Eficiência orçamentária',
      target: 85,
      benchmark: 90
    },
    {
      id: 'growth',
      title: 'Crescimento MRR',
      value: '+28%',
      change: 15.2,
      trend: 'up',
      icon: TrendingUp,
      color: 'from-pink-500 to-rose-600',
      description: 'Crescimento mensal',
      target: 25,
      benchmark: 20
    }
  ];

  const filteredMetrics = selectedCategory === 'all' 
    ? metricCards 
    : metricCards.filter(m => {
        if (selectedCategory === 'financial') return ['revenue', 'utilization', 'growth'].includes(m.id);
        if (selectedCategory === 'operational') return ['completion', 'productivity'].includes(m.id);
        if (selectedCategory === 'customer') return ['satisfaction'].includes(m.id);
        return true;
      });

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl p-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-3xl flex items-center justify-center shadow-2xl animate-glow">
            <BarChart3 size={32} className="text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              Métricas Avançadas
            </h2>
            <p className="text-gray-600 dark:text-gray-300 text-lg font-medium">
              Analytics empresarial em tempo real
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent shadow-lg"
          >
            <option value="all">Todas as Métricas</option>
            <option value="financial">Financeiras</option>
            <option value="operational">Operacionais</option>
            <option value="customer">Cliente</option>
          </select>
          
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent shadow-lg"
          >
            <option value="current_week">Semana Atual</option>
            <option value="current_month">Mês Atual</option>
            <option value="current_quarter">Trimestre Atual</option>
            <option value="current_year">Ano Atual</option>
          </select>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMetrics.map((metric, index) => {
          const Icon = metric.icon;
          const currentValue = metric.numericValue ?? parseFloat(metric.value.toString().replace(/[^\d.-]/g, ''));
          const performanceVsTarget = metric.target ? (currentValue / metric.target) * 100 : 100;
          
          return (
            <div key={metric.id} className="group bg-white/90 dark:bg-gray-700/90 backdrop-blur-sm p-6 rounded-2xl border border-gray-200/50 dark:border-gray-600/50 shadow-lg hover:shadow-2xl transition-all duration-500 hover:scale-105 relative overflow-hidden">
              <div className={`absolute inset-0 bg-gradient-to-br ${metric.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}></div>
              
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 bg-gradient-to-br ${metric.color} rounded-2xl shadow-lg animate-float`} style={{ animationDelay: `${index * 0.2}s` }}>
                    <Icon size={24} className="text-white" />
                  </div>
                  <div className={`text-sm font-bold px-3 py-1 rounded-full ${
                    metric.trend === 'up' ? 'bg-green-100 text-green-700' : 
                    metric.trend === 'down' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
                  } shadow-lg`}>
                    {metric.change > 0 ? '+' : ''}{metric.change}%
                  </div>
                </div>
                
                <div className="text-3xl font-bold text-primary dark:text-white mb-2">
                  {metric.value}
                </div>
                <div className="text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-3">
                  {metric.title}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                  {metric.description}
                </div>

                {/* Progress vs Target */}
                {metric.target && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-600 dark:text-gray-300">Meta: {metric.target}</span>
                      <span className="font-bold text-primary dark:text-white">{performanceVsTarget.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${
                          performanceVsTarget >= 100 ? 'bg-green-500' :
                          performanceVsTarget >= 80 ? 'bg-yellow-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${Math.min(performanceVsTarget, 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Benchmark Comparison */}
                {metric.benchmark && (
                  <div className="mt-3 text-xs">
                    <span className="text-gray-600 dark:text-gray-300">vs. Benchmark: </span>
                    <span className={`font-bold ${
                      currentValue > metric.benchmark ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {currentValue > metric.benchmark ? 'Acima' : 'Abaixo'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Real-time System Status */}
      <div className="mt-8 bg-gradient-to-r from-gray-50 to-blue-50 dark:from-gray-700 dark:to-blue-900/20 p-6 rounded-2xl border border-gray-200 dark:border-gray-600">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-primary dark:text-white">Status do Sistema</h3>
          <div className={`px-4 py-2 rounded-xl font-bold text-white ${
            healthStatus === 'healthy' ? 'bg-green-500' :
            healthStatus === 'warning' ? 'bg-yellow-500' : 'bg-red-500'
          }`}>
            {healthStatus === 'healthy' ? 'Saudável' :
             healthStatus === 'warning' ? 'Atenção' : 'Crítico'}
          </div>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-white/80 dark:bg-gray-600/80 rounded-xl">
            <div className="text-lg font-bold text-primary dark:text-white">{Math.round(metrics.activeUsers)}</div>
            <div className="text-sm text-gray-600 dark:text-gray-300">Usuários Online</div>
          </div>
          <div className="text-center p-3 bg-white/80 dark:bg-gray-600/80 rounded-xl">
            <div className="text-lg font-bold text-primary dark:text-white">{Math.round(metrics.systemLoad)}%</div>
            <div className="text-sm text-gray-600 dark:text-gray-300">Carga Sistema</div>
          </div>
          <div className="text-center p-3 bg-white/80 dark:bg-gray-600/80 rounded-xl">
            <div className="text-lg font-bold text-primary dark:text-white">{metrics.responseTime.toFixed(1)}s</div>
            <div className="text-sm text-gray-600 dark:text-gray-300">Tempo Resposta</div>
          </div>
          <div className="text-center p-3 bg-white/80 dark:bg-gray-600/80 rounded-xl">
            <div className="text-lg font-bold text-green-600">{metrics.uptime.toFixed(1)}%</div>
            <div className="text-sm text-gray-600 dark:text-gray-300">Uptime</div>
          </div>
        </div>
      </div>
    </div>
  );
};
