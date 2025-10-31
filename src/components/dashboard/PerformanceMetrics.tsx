import React, { useState, useEffect } from 'react';
import { Activity, Target, TrendingUp, Users, Clock, Award, BarChart3, Zap } from 'lucide-react';

interface PerformanceMetric {
  id: string;
  name: string;
  value: number;
  target: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  change: number;
  category: 'operational' | 'financial' | 'customer' | 'team';
  benchmark: number;
  description: string;
}

export const PerformanceMetrics: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [timeframe, setTimeframe] = useState('monthly');
  
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([
    {
      id: '1',
      name: 'Tempo Médio de Implantação',
      value: 4.2,
      target: 4.0,
      unit: 'meses',
      trend: 'down',
      change: -8.5,
      category: 'operational',
      benchmark: 5.1,
      description: 'Tempo médio para completar uma implantação ERP'
    },
    {
      id: '2',
      name: 'Taxa de Sucesso de Projetos',
      value: 94.2,
      target: 95.0,
      unit: '%',
      trend: 'up',
      change: 3.2,
      category: 'operational',
      benchmark: 87.5,
      description: 'Percentual de projetos entregues com sucesso'
    },
    {
      id: '3',
      name: 'ROI Médio dos Clientes',
      value: 156,
      target: 150,
      unit: '%',
      trend: 'up',
      change: 12.3,
      category: 'financial',
      benchmark: 125,
      description: 'Retorno sobre investimento médio dos clientes'
    },
    {
      id: '4',
      name: 'Net Promoter Score',
      value: 72,
      target: 70,
      unit: 'pontos',
      trend: 'up',
      change: 8.1,
      category: 'customer',
      benchmark: 65,
      description: 'Índice de recomendação dos clientes'
    },
    {
      id: '5',
      name: 'Produtividade da Equipe',
      value: 87.3,
      target: 85.0,
      unit: '%',
      trend: 'up',
      change: 5.7,
      category: 'team',
      benchmark: 78.2,
      description: 'Eficiência média da equipe de consultores'
    },
    {
      id: '6',
      name: 'Margem de Lucro',
      value: 28.5,
      target: 25.0,
      unit: '%',
      trend: 'up',
      change: 4.2,
      category: 'financial',
      benchmark: 22.1,
      description: 'Margem de lucro líquida dos projetos'
    }
  ]);

  useEffect(() => {
    // Simulate real-time metric updates
    const interval = setInterval(() => {
      setMetrics(prev => prev.map(metric => ({
        ...metric,
        value: Math.max(0, metric.value + (Math.random() - 0.5) * 2),
        change: metric.change + (Math.random() - 0.5) * 1
      })));
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const getCategoryIcon = (category: PerformanceMetric['category']) => {
    switch (category) {
      case 'operational':
        return <Activity size={24} className="text-blue-600" />;
      case 'financial':
        return <TrendingUp size={24} className="text-green-600" />;
      case 'customer':
        return <Award size={24} className="text-purple-600" />;
      case 'team':
        return <Users size={24} className="text-orange-600" />;
      default:
        return <BarChart3 size={24} className="text-gray-600" />;
    }
  };

  const getCategoryColor = (category: PerformanceMetric['category']) => {
    switch (category) {
      case 'operational':
        return 'from-blue-500 to-blue-600';
      case 'financial':
        return 'from-green-500 to-green-600';
      case 'customer':
        return 'from-purple-500 to-purple-600';
      case 'team':
        return 'from-orange-500 to-orange-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp size={16} className="text-green-500" />;
      case 'down':
        return <TrendingUp size={16} className="text-red-500 rotate-180" />;
      default:
        return <Activity size={16} className="text-gray-500" />;
    }
  };

  const filteredMetrics = selectedCategory === 'all' 
    ? metrics 
    : metrics.filter(metric => metric.category === selectedCategory);

  const categoryStats = {
    operational: metrics.filter(m => m.category === 'operational'),
    financial: metrics.filter(m => m.category === 'financial'),
    customer: metrics.filter(m => m.category === 'customer'),
    team: metrics.filter(m => m.category === 'team')
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg">
            <BarChart3 className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Métricas de Performance
          </h3>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="all">Todas as Métricas</option>
            <option value="operational">Operacionais</option>
            <option value="financial">Financeiras</option>
            <option value="customer">Cliente</option>
            <option value="team">Equipe</option>
          </select>
          
          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="daily">Diário</option>
            <option value="weekly">Semanal</option>
            <option value="monthly">Mensal</option>
            <option value="quarterly">Trimestral</option>
          </select>
        </div>
      </div>

      {/* Category Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {Object.entries(categoryStats).map(([category, categoryMetrics]) => {
          const avgPerformance = categoryMetrics.reduce((sum, m) => sum + (m.value / m.target) * 100, 0) / categoryMetrics.length;
          
          return (
            <div key={category} className={`bg-gradient-to-br ${getCategoryColor(category as any)} p-6 rounded-xl shadow-lg text-white`}>
              <div className="flex items-center justify-between mb-4">
                {getCategoryIcon(category as any)}
                <div className="text-right">
                  <div className="text-2xl font-bold">{Math.round(avgPerformance)}%</div>
                  <div className="text-sm opacity-90">Performance</div>
                </div>
              </div>
              <div className="text-sm font-medium capitalize opacity-90">
                {category === 'operational' ? 'Operacional' :
                 category === 'financial' ? 'Financeiro' :
                 category === 'customer' ? 'Cliente' : 'Equipe'}
              </div>
              <div className="text-xs opacity-75 mt-1">
                {categoryMetrics.length} métricas
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMetrics.map((metric) => (
          <div key={metric.id} className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                {getCategoryIcon(metric.category)}
                <h4 className="font-semibold text-primary dark:text-white">{metric.name}</h4>
              </div>
              <div className="flex items-center space-x-1">
                {getTrendIcon(metric.trend)}
                <span className={`text-sm font-bold ${
                  metric.trend === 'up' ? 'text-green-600' : 
                  metric.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {metric.change > 0 ? '+' : ''}{metric.change.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-bold text-primary dark:text-white">
                  {metric.value.toFixed(1)}
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-400">{metric.unit}</span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-300">Meta:</span>
                  <span className="font-bold text-accent">{metric.target} {metric.unit}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-300">Benchmark:</span>
                  <span className="font-bold text-gray-700 dark:text-gray-300">{metric.benchmark} {metric.unit}</span>
                </div>
              </div>

              <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3 shadow-inner">
                <div
                  className={`h-3 rounded-full transition-all duration-500 ${
                    metric.value >= metric.target ? 'bg-green-500' : 
                    metric.value >= metric.target * 0.8 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.min((metric.value / metric.target) * 100, 100)}%` }}
                />
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                {metric.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};