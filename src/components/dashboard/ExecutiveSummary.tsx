import React, { useState } from 'react';
import { Crown, TrendingUp, Target, Award, Users, DollarSign, Calendar, BarChart3 } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { formatCurrency, toNumber } from '../../utils/formatters';

export const ExecutiveSummary: React.FC = () => {
  const { projects, risks, companies } = useData();
  const [selectedPeriod, setSelectedPeriod] = useState('current_quarter');

  // Calculate executive metrics
  const totalRevenue = companies.reduce((sum, company) => sum + toNumber(company.contractData?.value), 0);
  const activeProjects = projects.filter(p => p.status === 'in_progress').length;
  const completionRate = projects.length > 0 ? (projects.filter(p => p.status === 'completed').length / projects.length) * 100 : 0;
  const riskScore = risks.filter(r => r.level === 'critical' || r.level === 'high').length;
  const teamEfficiency = 94.2; // Calculated metric
  const clientSatisfaction = 4.6; // Average rating

  const executiveMetrics = [
    {
      title: 'Receita Total',
      value: formatCurrency(totalRevenue),
      change: '+12.5%',
      trend: 'up',
      icon: DollarSign,
      color: 'from-green-500 to-emerald-600'
    },
    {
      title: 'Taxa de Conclusão',
      value: `${completionRate.toFixed(1)}%`,
      change: '+8.3%',
      trend: 'up',
      icon: Target,
      color: 'from-blue-500 to-blue-600'
    },
    {
      title: 'Eficiência da Equipe',
      value: `${teamEfficiency}%`,
      change: '+5.7%',
      trend: 'up',
      icon: Users,
      color: 'from-purple-500 to-purple-600'
    },
    {
      title: 'Satisfação Cliente',
      value: `${clientSatisfaction}/5`,
      change: '+0.4',
      trend: 'up',
      icon: Award,
      color: 'from-orange-500 to-orange-600'
    }
  ];

  const strategicGoals = [
    {
      title: 'Expansão de Mercado',
      progress: 78,
      target: 'Q2 2024',
      status: 'on_track',
      description: 'Aumentar base de clientes em 25%'
    },
    {
      title: 'Otimização Operacional',
      progress: 92,
      target: 'Q1 2024',
      status: 'ahead',
      description: 'Reduzir tempo de implantação em 20%'
    },
    {
      title: 'Inovação Tecnológica',
      progress: 65,
      target: 'Q3 2024',
      status: 'on_track',
      description: 'Implementar IA em 80% dos processos'
    },
    {
      title: 'Excelência em Qualidade',
      progress: 88,
      target: 'Q2 2024',
      status: 'on_track',
      description: 'Manter satisfação acima de 4.5/5'
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ahead':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'on_track':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'at_risk':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'behind':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'ahead':
        return 'Adiantado';
      case 'on_track':
        return 'No Prazo';
      case 'at_risk':
        return 'Em Risco';
      case 'behind':
        return 'Atrasado';
      default:
        return 'Indefinido';
    }
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl p-8 relative overflow-hidden">
      {/* Premium Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-transparent to-primary/5"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-accent/10 to-transparent rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-primary/10 to-transparent rounded-full blur-2xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 via-yellow-500 to-orange-500 rounded-3xl flex items-center justify-center shadow-2xl animate-glow">
              <Crown size={32} className="text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-bold bg-gradient-to-r from-yellow-600 via-orange-500 to-red-500 bg-clip-text text-transparent">
                Resumo Executivo
              </h2>
              <p className="text-gray-600 dark:text-gray-300 text-lg font-medium">
                Visão estratégica e indicadores de alto nível
              </p>
            </div>
          </div>
          
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-6 py-3 bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm border-2 border-gray-200 dark:border-gray-600 rounded-2xl focus:ring-4 focus:ring-accent/20 focus:border-accent transition-all duration-300 shadow-lg"
          >
            <option value="current_quarter">Trimestre Atual</option>
            <option value="last_quarter">Trimestre Anterior</option>
            <option value="current_year">Ano Atual</option>
            <option value="last_year">Ano Anterior</option>
          </select>
        </div>

        {/* Executive KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {executiveMetrics.map((metric, index) => {
            const Icon = metric.icon;
            return (
              <div key={index} className="group bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm p-6 rounded-2xl border border-gray-200/50 dark:border-gray-600/50 shadow-lg hover:shadow-2xl transition-all duration-500 hover:scale-105 relative overflow-hidden">
                <div className={`absolute inset-0 bg-gradient-to-br ${metric.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}></div>
                
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3 bg-gradient-to-br ${metric.color} rounded-2xl shadow-lg animate-float`} style={{ animationDelay: `${index * 0.2}s` }}>
                      <Icon size={24} className="text-white" />
                    </div>
                    <div className={`text-sm font-bold px-3 py-1 rounded-full ${
                      metric.trend === 'up' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {metric.change}
                    </div>
                  </div>
                  
                  <div className="text-3xl font-bold text-primary dark:text-white mb-2">
                    {metric.value}
                  </div>
                  <div className="text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    {metric.title}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Strategic Goals */}
        <div className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-600/50 shadow-lg p-8">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg">
              <Target size={24} className="text-white" />
            </div>
            <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Objetivos Estratégicos
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {strategicGoals.map((goal, index) => (
              <div key={index} className="bg-white/90 dark:bg-gray-600/90 backdrop-blur-sm p-6 rounded-xl border border-gray-200/50 dark:border-gray-500/50 shadow-lg hover:shadow-xl transition-all duration-300">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-bold text-primary dark:text-white">{goal.title}</h4>
                  <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(goal.status)}`}>
                    {getStatusLabel(goal.status)}
                  </span>
                </div>
                
                <p className="text-gray-600 dark:text-gray-300 mb-4 font-medium">{goal.description}</p>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Progresso:</span>
                    <span className="font-bold text-primary dark:text-white">{goal.progress}%</span>
                  </div>
                  
                  <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3 shadow-inner">
                    <div
                      className="bg-gradient-to-r from-accent to-accent-dark h-3 rounded-full shadow-lg transition-all duration-1000 relative overflow-hidden"
                      style={{ width: `${goal.progress}%` }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent"></div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Meta:</span>
                    <span className="font-bold text-accent">{goal.target}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Executive Summary Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
          <div className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-800/20 p-8 rounded-2xl border border-blue-200/50 dark:border-blue-700/50 shadow-lg">
            <div className="flex items-center space-x-3 mb-6">
              <BarChart3 size={28} className="text-blue-600" />
              <h4 className="text-xl font-bold text-blue-900 dark:text-blue-100">Performance Geral</h4>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-blue-700 dark:text-blue-300 font-medium">Projetos no Prazo:</span>
                <span className="text-2xl font-bold text-blue-900 dark:text-blue-100">87%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-blue-700 dark:text-blue-300 font-medium">ROI Médio:</span>
                <span className="text-2xl font-bold text-blue-900 dark:text-blue-100">156%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-blue-700 dark:text-blue-300 font-medium">Tempo Médio Impl.:</span>
                <span className="text-2xl font-bold text-blue-900 dark:text-blue-100">4.2 meses</span>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-900/20 dark:to-emerald-800/20 p-8 rounded-2xl border border-green-200/50 dark:border-green-700/50 shadow-lg">
            <div className="flex items-center space-x-3 mb-6">
              <Award size={28} className="text-green-600" />
              <h4 className="text-xl font-bold text-green-900 dark:text-green-100">Qualidade</h4>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-green-700 dark:text-green-300 font-medium">Satisfação Cliente:</span>
                <span className="text-2xl font-bold text-green-900 dark:text-green-100">{clientSatisfaction}/5</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-green-700 dark:text-green-300 font-medium">Taxa de Retenção:</span>
                <span className="text-2xl font-bold text-green-900 dark:text-green-100">96%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-green-700 dark:text-green-300 font-medium">NPS Score:</span>
                <span className="text-2xl font-bold text-green-900 dark:text-green-100">+72</span>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-violet-100 dark:from-purple-900/20 dark:to-violet-800/20 p-8 rounded-2xl border border-purple-200/50 dark:border-purple-700/50 shadow-lg">
            <div className="flex items-center space-x-3 mb-6">
              <TrendingUp size={28} className="text-purple-600" />
              <h4 className="text-xl font-bold text-purple-900 dark:text-purple-100">Crescimento</h4>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-purple-700 dark:text-purple-300 font-medium">Crescimento MRR:</span>
                <span className="text-2xl font-bold text-purple-900 dark:text-purple-100">+23%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-700 dark:text-purple-300 font-medium">Novos Clientes:</span>
                <span className="text-2xl font-bold text-purple-900 dark:text-purple-100">+15</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-700 dark:text-purple-300 font-medium">Market Share:</span>
                <span className="text-2xl font-bold text-purple-900 dark:text-purple-100">12.8%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
