import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { KPI } from '../../types';

interface KPICardProps {
  kpi: KPI;
}

export const KPICard: React.FC<KPICardProps> = ({ kpi }) => {
  const getTrendIcon = () => {
    switch (kpi.trend) {
      case 'up':
        return <TrendingUp size={16} className="text-green-500" />;
      case 'down':
        return <TrendingDown size={16} className="text-red-500" />;
      default:
        return <Minus size={16} className="text-gray-500" />;
    }
  };

  const getTrendColor = () => {
    switch (kpi.trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200 hover:shadow-lg transition-all duration-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-600">{kpi.title}</h3>
        {getTrendIcon()}
      </div>
      
      <div className="flex items-baseline space-x-2">
        <span className="text-2xl font-bold text-gray-900">
          {kpi.value.toLocaleString('pt-BR')}
        </span>
        <span className="text-sm text-gray-500">{kpi.unit}</span>
      </div>

      {kpi.change !== 0 && (
        <div className={`flex items-center space-x-1 mt-2 text-sm ${getTrendColor()}`}>
          <span>{kpi.change > 0 ? '+' : ''}{kpi.change}</span>
          <span className="text-gray-500">vs. período anterior</span>
        </div>
      )}

      {kpi.target && (
        <div className="mt-3">
          <div className="flex justify-between text-xs text-gray-600 mb-1">
            <span>Progresso</span>
            <span>{Math.round((kpi.value / kpi.target) * 100)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-accent h-2 rounded-full transition-all duration-300"
              style={{ width: `${Math.min((kpi.value / kpi.target) * 100, 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};