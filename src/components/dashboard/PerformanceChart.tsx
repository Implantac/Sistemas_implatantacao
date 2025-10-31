import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Activity, Zap } from 'lucide-react';

interface PerformanceChartProps {
  timeRange: string;
}

export const PerformanceChart: React.FC<PerformanceChartProps> = ({ timeRange }) => {
  const [chartData, setChartData] = useState<number[]>([]);
  const [selectedMetric, setSelectedMetric] = useState('progress');

  useEffect(() => {
    // Simulate chart data based on time range
    const generateData = () => {
      const points = timeRange === '24h' ? 24 : timeRange === '7days' ? 7 : timeRange === '30days' ? 30 : 90;
      return Array.from({ length: points }, () => Math.floor(Math.random() * 100));
    };
    
    setChartData(generateData());
  }, [timeRange]);

  const maxValue = Math.max(...chartData);
  const minValue = Math.min(...chartData);
  const avgValue = chartData.reduce((sum, val) => sum + val, 0) / chartData.length;

  const metrics = [
    { id: 'progress', label: 'Progresso', icon: TrendingUp, color: 'bg-blue-500' },
    { id: 'performance', label: 'Performance', icon: Activity, color: 'bg-green-500' },
    { id: 'efficiency', label: 'Eficiência', icon: Zap, color: 'bg-purple-500' }
  ];

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg">
            <BarChart3 className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Análise de Performance
          </h3>
        </div>
        
        <div className="flex items-center space-x-2">
          {metrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <button
                key={metric.id}
                onClick={() => setSelectedMetric(metric.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-300 ${
                  selectedMetric === metric.id
                    ? 'bg-accent text-white shadow-lg'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                <Icon size={16} />
                <span className="text-sm font-medium">{metric.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chart Area */}
      <div className="relative h-64 mb-6">
        <div className="absolute inset-0 flex items-end justify-between space-x-1 px-4">
          {chartData.map((value, index) => (
            <div
              key={index}
              className="flex-1 bg-gradient-to-t from-accent to-accent-light rounded-t-lg transition-all duration-500 hover:from-accent-dark hover:to-accent relative group"
              style={{ height: `${(value / maxValue) * 100}%` }}
            >
              <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                {value}%
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chart Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center p-4 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-xl border border-green-200/50 dark:border-green-700/50">
          <div className="text-2xl font-bold text-green-900 dark:text-green-100">{Math.round(maxValue)}%</div>
          <div className="text-sm text-green-700 dark:text-green-300 font-medium">Máximo</div>
        </div>
        <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl border border-blue-200/50 dark:border-blue-700/50">
          <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{Math.round(avgValue)}%</div>
          <div className="text-sm text-blue-700 dark:text-blue-300 font-medium">Média</div>
        </div>
        <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 rounded-xl border border-orange-200/50 dark:border-orange-700/50">
          <div className="text-2xl font-bold text-orange-900 dark:text-orange-100">{Math.round(minValue)}%</div>
          <div className="text-sm text-orange-700 dark:text-orange-300 font-medium">Mínimo</div>
        </div>
      </div>
    </div>
  );
};