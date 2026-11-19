import React, { useState, useEffect } from 'react';
import { Crown, Target, TrendingUp, Users, DollarSign, Activity, BarChart3, Zap, Globe, Shield, Brain, Rocket, Award } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';
import { formatCurrency, toNumber } from '../../utils/formatters';

interface ExecutiveMetric {
  title: string;
  value: string;
  change: string;
  trend: 'up' | 'down' | 'stable';
  icon: React.ComponentType<{ size?: string | number; className?: string }>;
  color: string;
  description: string;
  benchmark: string;
  target: string;
}

interface StrategicGoal {
  title: string;
  progress: number;
  target: string;
  status: 'ahead' | 'on_track' | 'at_risk' | 'behind';
  description: string;
  owner: string;
  budget: number;
  spent: number;
  roi: number;
}

export const AdvancedDashboard: React.FC = () => {
  const { showInfo } = useToast();
  const { companies } = useData();
  const [selectedPeriod, setSelectedPeriod] = useState('current_quarter');
  const [realTimeMetrics, setRealTimeMetrics] = useState({
    activeUsers: 47,
    systemPerformance: 94.2,
    customerSatisfaction: 4.7,
    revenueGrowth: 23.5,
    marketShare: 12.8,
    npsScore: 72
  });

  const totalRevenue = companies.reduce((sum, c) => sum + toNumber(c.contractData?.value), 0);

  useEffect(() => {
    const interval = setInterval(() => {
      setRealTimeMetrics(prev => ({
        activeUsers: Math.max(30, Math.min(80, prev.activeUsers + (Math.random() - 0.5) * 6)),
        systemPerformance: Math.max(85, Math.min(99, prev.systemPerformance + (Math.random() - 0.5) * 2)),
        customerSatisfaction: Math.max(4.0, Math.min(5.0, prev.customerSatisfaction + (Math.random() - 0.5) * 0.2)),
        revenueGrowth: Math.max(15, Math.min(35, prev.revenueGrowth + (Math.random() - 0.5) * 3)),
        marketShare: Math.max(10, Math.min(20, prev.marketShare + (Math.random() - 0.5) * 1)),
        npsScore: Math.max(60, Math.min(85, prev.npsScore + (Math.random() - 0.5) * 5))
      }));
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const executiveMetrics: ExecutiveMetric[] = [
    {
      title: 'Receita Recorrente',
      value: formatCurrency(totalRevenue),
      change: `+${realTimeMetrics.revenueGrowth.toFixed(1)}%`,
      trend: 'up',
      icon: DollarSign,
      color: 'from-green-500 to-emerald-600',
      description: 'Crescimento sustentável da receita',
      benchmark: 'Mercado: +18%',
      target: `Meta: ${formatCurrency(2500000)}`
    },
    {
      title: 'Performance Operacional',
      value: `${realTimeMetrics.systemPerformance.toFixed(1)}%`,
      change: '+5.2%',
      trend: 'up',
      icon: Target,
      color: 'from-blue-500 to-blue-600',
      description: 'Excelência operacional',
      benchmark: 'Indústria: 87%',
      target: 'Meta: 95%'
    },
    {
      title: 'Satisfação Cliente',
      value: `${realTimeMetrics.customerSatisfaction.toFixed(1)}/5`,
      change: '+0.3',
      trend: 'up',
      icon: Users,
      color: 'from-purple-500 to-purple-600',
      description: 'Relacionamento premium',
      benchmark: 'Setor: 4.1/5',
      target: 'Meta: 4.8/5'
    },
    {
      title: 'Market Share',
      value: `${realTimeMetrics.marketShare.toFixed(1)}%`,
      change: '+2.3%',
      trend: 'up',
      icon: Globe,
      color: 'from-indigo-500 to-purple-600',
      description: 'Participação de mercado',
      benchmark: 'Líder: 28%',
      target: 'Meta: 25%'
    },
    {
      title: 'NPS Score',
      value: `+${realTimeMetrics.npsScore.toFixed(0)}`,
      change: '+12',
      trend: 'up',
      icon: Award,
      color: 'from-orange-500 to-red-500',
      description: 'Net Promoter Score',
      benchmark: 'Excelente: +70',
      target: 'Meta: +80'
    },
    {
      title: 'Innovation Index',
      value: '87.3',
      change: '+12.1%',
      trend: 'up',
      icon: Rocket,
      color: 'from-pink-500 to-rose-600',
      description: 'Índice de inovação',
      benchmark: 'Top 10%',
      target: 'Meta: 90+'
    }
  ];

  const strategicGoals: StrategicGoal[] = [
    {
      title: 'Expansão Internacional',
      progress: 78,
      target: 'Q2 2024',
      status: 'on_track',
      description: 'Entrada em 3 novos países da América Latina',
      owner: 'Maria Silva',
      budget: 2500000,
      spent: 1950000,
      roi: 180
    },
    {
      title: 'Transformação Digital',
      progress: 92,
      target: 'Q1 2024',
      status: 'ahead',
      description: 'Modernização completa da plataforma com IA',
      owner: 'João Santos',
      budget: 1800000,
      spent: 1656000,
      roi: 245
    },
    {
      title: 'Excelência Operacional',
      progress: 65,
      target: 'Q3 2024',
      status: 'on_track',
      description: 'Otimização de processos e redução de custos',
      owner: 'Ana Costa',
      budget: 800000,
      spent: 520000,
      roi: 156
    },
    {
      title: 'Sustentabilidade ESG',
      progress: 45,
      target: 'Q4 2024',
      status: 'at_risk',
      description: 'Implementação de práticas ESG e certificações',
      owner: 'Roberto Cliente',
      budget: 600000,
      spent: 270000,
      roi: 89
    }
  ];

  const getStatusColor = (status: StrategicGoal['status']) => {
    switch (status) {
      case 'ahead':
        return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-700';
      case 'on_track':
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-700';
      case 'at_risk':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-700';
      case 'behind':
        return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-700';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/20 dark:text-gray-300 dark:border-gray-700';
    }
  };

  const getStatusLabel = (status: StrategicGoal['status']) => {
    switch (status) {
      case 'ahead':
        return '🚀 Adiantado';
      case 'on_track':
        return '✅ No Prazo';
      case 'at_risk':
        return '⚠️ Em Risco';
      case 'behind':
        return '🔴 Atrasado';
      default:
        return '❓ Indefinido';
    }
  };

  return (
    <div className="space-y-8">
      {/* Executive Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-yellow-50 via-orange-50 to-red-50 dark:from-yellow-900/20 dark:via-orange-900/20 dark:to-red-900/20 rounded-3xl border-2 border-yellow-200/50 dark:border-yellow-700/50 p-8 shadow-2xl">
        <div className="absolute inset-0 bg-gradient-to-br from-yellow-400/10 via-orange-400/10 to-red-400/10"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-yellow-300/20 to-transparent rounded-full blur-3xl animate-pulse"></div>
        
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 via-orange-500 to-red-500 rounded-3xl flex items-center justify-center shadow-2xl animate-glow">
              <Crown size={40} className="text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-yellow-600 via-orange-500 to-red-500 bg-clip-text text-transparent">
                Executive Command Center
              </h1>
              <p className="text-gray-600 dark:text-gray-300 text-xl font-medium mt-2">
                Visão estratégica de alto nível • {realTimeMetrics.activeUsers} usuários ativos • Market Cap: $2.8B
              </p>
            </div>
          </div>
          
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-6 py-3 bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm border-2 border-yellow-200 dark:border-yellow-600 rounded-2xl focus:ring-4 focus:ring-yellow-300/20 focus:border-yellow-400 transition-all duration-300 shadow-lg text-lg font-semibold"
          >
            <option value="current_quarter">Q1 2024</option>
            <option value="last_quarter">Q4 2023</option>
            <option value="current_year">Ano 2024</option>
            <option value="last_year">Ano 2023</option>
          </select>
        </div>
      </div>

      {/* Executive KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        {executiveMetrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <div key={index} className="group bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm p-6 rounded-3xl border-2 transition-all duration-500 cursor-pointer hover:scale-110 hover:shadow-3xl relative overflow-hidden border-gray-200/50 dark:border-gray-700/50 hover:border-accent/30">
              <div className={`absolute inset-0 bg-gradient-to-br ${metric.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}></div>
              
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 bg-gradient-to-br ${metric.color} rounded-2xl shadow-xl animate-float`} style={{ animationDelay: `${index * 0.2}s` }}>
                    <Icon size={24} className="text-white" />
                  </div>
                  <div className={`text-sm font-bold px-3 py-1 rounded-full ${
                    metric.trend === 'up' ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-300'
                  } shadow-lg`}>
                    {metric.change}
                  </div>
                </div>
                
                <div className="text-2xl font-bold text-primary dark:text-white mb-2">
                  {metric.value}
                </div>
                <div className="text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-2">
                  {metric.title}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-2">
                  {metric.description}
                </div>
                <div className="text-xs text-accent font-bold">
                  {metric.benchmark}
                </div>
                <div className="text-xs text-primary dark:text-white font-bold">
                  {metric.target}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Strategic Goals */}
      <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl p-8">
        <div className="flex items-center space-x-4 mb-8">
          <div className="p-4 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-xl">
            <Target size={32} className="text-white" />
          </div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Objetivos Estratégicos 2024
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {strategicGoals.map((goal, index) => (
            <div key={index} className="bg-white/90 dark:bg-gray-700/90 backdrop-blur-sm p-8 rounded-2xl border border-gray-200/50 dark:border-gray-600/50 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-primary dark:text-white">{goal.title}</h3>
                <span className={`inline-flex px-4 py-2 rounded-full text-sm font-bold border ${getStatusColor(goal.status)} shadow-lg`}>
                  {getStatusLabel(goal.status)}
                </span>
              </div>
              
              <p className="text-gray-600 dark:text-gray-300 mb-6 text-lg font-medium">{goal.description}</p>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between text-lg">
                  <span className="text-gray-600 dark:text-gray-300 font-semibold">Progresso:</span>
                  <span className="font-bold text-primary dark:text-white text-xl">{goal.progress}%</span>
                </div>
                
                <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-4 shadow-inner">
                  <div
                    className="bg-gradient-to-r from-accent to-accent-dark h-4 rounded-full shadow-lg transition-all duration-1000 relative overflow-hidden"
                    style={{ width: `${goal.progress}%` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/30 to-transparent animate-pulse"></div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-300 font-semibold">Meta:</span>
                    <span className="font-bold text-accent">{goal.target}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-300 font-semibold">ROI:</span>
                    <span className="font-bold text-green-600">{goal.roi}%</span>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-300 font-semibold">Orçamento:</span>
                    <span className="font-bold text-primary dark:text-white">{formatCurrency(goal.budget)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-300 font-semibold">Gasto:</span>
                    <span className="font-bold text-orange-600">{formatCurrency(goal.spent)}</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-300 font-semibold">Responsável:</span>
                  <span className="font-bold text-primary dark:text-white">{goal.owner}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Innovation Pipeline */}
      <div className="bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 dark:from-indigo-900/20 dark:via-purple-900/20 dark:to-pink-900/20 p-8 rounded-3xl border border-indigo-200/50 dark:border-indigo-700/50 shadow-2xl">
        <div className="flex items-center space-x-4 mb-8">
          <div className="p-4 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-2xl shadow-xl">
            <Brain size={32} className="text-white" />
          </div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
            Pipeline de Inovação 2024
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          <div className="text-center p-6 bg-white/80 dark:bg-gray-700/80 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="text-3xl font-bold text-indigo-900 dark:text-indigo-100 mb-2">12</div>
            <div className="text-indigo-700 dark:text-indigo-300 font-semibold">Projetos IA</div>
            <div className="text-xs text-indigo-600 dark:text-indigo-400 mt-1">Machine Learning</div>
          </div>
          <div className="text-center p-6 bg-white/80 dark:bg-gray-700/80 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="text-3xl font-bold text-purple-900 dark:text-purple-100 mb-2">28</div>
            <div className="text-purple-700 dark:text-purple-300 font-semibold">Automações</div>
            <div className="text-xs text-purple-600 dark:text-purple-400 mt-1">RPA & Workflows</div>
          </div>
          <div className="text-center p-6 bg-white/80 dark:bg-gray-700/80 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="text-3xl font-bold text-pink-900 dark:text-pink-100 mb-2">45</div>
            <div className="text-pink-700 dark:text-pink-300 font-semibold">Integrações</div>
            <div className="text-xs text-pink-600 dark:text-pink-400 mt-1">APIs & Webhooks</div>
          </div>
          <div className="text-center p-6 bg-white/80 dark:bg-gray-700/80 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="text-3xl font-bold text-orange-900 dark:text-orange-100 mb-2">97%</div>
            <div className="text-orange-700 dark:text-orange-300 font-semibold">Digitalização</div>
            <div className="text-xs text-orange-600 dark:text-orange-400 mt-1">Processos Digitais</div>
          </div>
          <div className="text-center p-6 bg-white/80 dark:bg-gray-700/80 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="text-3xl font-bold text-blue-900 dark:text-blue-100 mb-2">156%</div>
            <div className="text-blue-700 dark:text-blue-300 font-semibold">ROI Médio</div>
            <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">Return on Investment</div>
          </div>
        </div>
      </div>
    </div>
  );
};
