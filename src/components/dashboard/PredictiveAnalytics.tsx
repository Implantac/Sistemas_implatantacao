import React, { useState, useEffect } from 'react';
import { TrendingUp, Target, AlertTriangle, BarChart3, Calendar, DollarSign, Users, Activity } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { toNumber } from '../../utils/formatters';

interface Prediction {
  metric: string;
  currentValue: number;
  predictedValue: number;
  confidence: number;
  timeframe: string;
  trend: 'up' | 'down' | 'stable';
  impact: 'positive' | 'negative' | 'neutral';
}

export const PredictiveAnalytics: React.FC = () => {
  const { projects } = useData();
  const completedRate = projects.length > 0
    ? Math.round((projects.filter(p => p.status === 'completed').length / projects.length) * 100)
    : 0;
  const totalSpent = projects.reduce((sum, p) => sum + toNumber(p.spent), 0);
  const totalBudget = projects.reduce((sum, p) => sum + toNumber(p.budget), 0);
  const budgetUsage = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
  const averageProgress = projects.length > 0
    ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
    : 0;

  const [predictions] = useState<Prediction[]>([
    {
      metric: 'Taxa de Conclusão de Projetos',
      currentValue: completedRate,
      predictedValue: completedRate + 7,
      confidence: 87,
      timeframe: '30 dias',
      trend: 'up',
      impact: 'positive'
    },
    {
      metric: 'Utilização de Orçamento',
      currentValue: budgetUsage,
      predictedValue: budgetUsage + 16,
      confidence: 92,
      timeframe: '60 dias',
      trend: 'up',
      impact: 'negative'
    },
    {
      metric: 'Satisfação do Cliente',
      currentValue: 4.2,
      predictedValue: 4.6,
      confidence: 78,
      timeframe: '90 dias',
      trend: 'up',
      impact: 'positive'
    },
    {
      metric: 'Tempo Médio de Entrega',
      currentValue: averageProgress,
      predictedValue: averageProgress - 7,
      confidence: 83,
      timeframe: '45 dias',
      trend: 'down',
      impact: 'positive'
    }
  ]);

  const [selectedTimeframe, setSelectedTimeframe] = useState('30');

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

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'positive':
        return 'text-green-600';
      case 'negative':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getMetricIcon = (metric: string) => {
    if (metric.includes('Conclusão')) return <Target size={20} className="text-blue-600" />;
    if (metric.includes('Orçamento')) return <DollarSign size={20} className="text-green-600" />;
    if (metric.includes('Satisfação')) return <Users size={20} className="text-purple-600" />;
    if (metric.includes('Tempo')) return <Calendar size={20} className="text-orange-600" />;
    return <BarChart3 size={20} className="text-gray-600" />;
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl shadow-lg">
            <TrendingUp className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Análise Preditiva
          </h3>
        </div>
        
        <select
          value={selectedTimeframe}
          onChange={(e) => setSelectedTimeframe(e.target.value)}
          className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
        >
          <option value="30">Próximos 30 dias</option>
          <option value="60">Próximos 60 dias</option>
          <option value="90">Próximos 90 dias</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {predictions.map((prediction, index) => (
          <div key={index} className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                {getMetricIcon(prediction.metric)}
                <h4 className="font-semibold text-primary dark:text-white">{prediction.metric}</h4>
              </div>
              <div className="flex items-center space-x-2">
                {getTrendIcon(prediction.trend)}
                <span className={`text-sm font-medium ${getImpactColor(prediction.impact)}`}>
                  {prediction.impact === 'positive' ? 'Positivo' : prediction.impact === 'negative' ? 'Negativo' : 'Neutro'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="text-center p-4 bg-gray-50 dark:bg-gray-600 rounded-lg">
                <div className="text-2xl font-bold text-primary dark:text-white">{prediction.currentValue}</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">Atual</div>
              </div>
              <div className="text-center p-4 bg-accent-light rounded-lg">
                <div className="text-2xl font-bold text-accent-dark">{prediction.predictedValue}</div>
                <div className="text-sm text-accent-dark">Previsto</div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-300">Confiança da Predição:</span>
                <div className="flex items-center space-x-2">
                  <div className="w-16 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${prediction.confidence}%` }}
                    />
                  </div>
                  <span className="font-bold text-primary dark:text-white">{prediction.confidence}%</span>
                </div>
              </div>
              
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-300">Prazo:</span>
                <span className="font-medium text-primary dark:text-white">{prediction.timeframe}</span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-300">Variação:</span>
                <span className={`font-bold ${prediction.trend === 'up' ? 'text-green-600' : prediction.trend === 'down' ? 'text-red-600' : 'text-gray-600'}`}>
                  {prediction.trend === 'up' ? '+' : prediction.trend === 'down' ? '-' : ''}
                  {Math.abs(prediction.predictedValue - prediction.currentValue)}
                  {prediction.metric.includes('%') ? 'pp' : prediction.metric.includes('Satisfação') ? ' pontos' : '%'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
