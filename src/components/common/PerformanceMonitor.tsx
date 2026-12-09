import React, { useState, useEffect } from 'react';
import { Activity, Clock, Database, Wifi, Server } from 'lucide-react';

interface PerformanceMetric {
  name: string;
  value: number;
  unit: string;
  status: 'good' | 'warning' | 'critical';
  threshold: { warning: number; critical: number };
  icon: React.ComponentType<{ size?: string | number; className?: string }>;
}

export const PerformanceMonitor: React.FC = () => {
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([
    {
      name: 'Tempo de Carregamento',
      value: 1.2,
      unit: 's',
      status: 'good',
      threshold: { warning: 2.0, critical: 3.0 },
      icon: Clock
    },
    {
      name: 'Uso de Memória',
      value: 45,
      unit: '%',
      status: 'good',
      threshold: { warning: 70, critical: 90 },
      icon: Database
    },
    {
      name: 'Latência de Rede',
      value: 23,
      unit: 'ms',
      status: 'good',
      threshold: { warning: 100, critical: 200 },
      icon: Wifi
    },
    {
      name: 'CPU Usage',
      value: 32,
      unit: '%',
      status: 'good',
      threshold: { warning: 70, critical: 90 },
      icon: Server
    }
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(prev => prev.map(metric => {
        const variation = (Math.random() - 0.5) * 10;
        let newValue = Math.max(0, metric.value + variation);
        
        // Apply realistic bounds
        if (metric.unit === '%') {
          newValue = Math.min(100, newValue);
        } else if (metric.name === 'Tempo de Carregamento') {
          newValue = Math.max(0.5, Math.min(5.0, newValue));
        } else if (metric.name === 'Latência de Rede') {
          newValue = Math.max(5, Math.min(300, newValue));
        }

        let status: 'good' | 'warning' | 'critical' = 'good';
        if (newValue >= metric.threshold.critical) {
          status = 'critical';
        } else if (newValue >= metric.threshold.warning) {
          status = 'warning';
        }

        return { ...metric, value: newValue, status };
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'critical':
        return 'text-red-500 bg-red-100 border-red-200';
      case 'warning':
        return 'text-yellow-500 bg-yellow-100 border-yellow-200';
      default:
        return 'text-green-500 bg-green-100 border-green-200';
    }
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-6">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg">
          <Activity className="h-6 w-6 text-white" />
        </div>
        <h3 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          Monitor de Performance
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.name} className="bg-white/80 dark:bg-gray-700/80 p-4 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
              <div className="flex items-center justify-between mb-3">
                <Icon size={20} className="text-gray-600 dark:text-gray-300" />
                <div className={`px-2 py-1 rounded-full text-xs font-bold border ${getStatusColor(metric.status)}`}>
                  {metric.status === 'good' ? 'OK' : metric.status === 'warning' ? 'ATENÇÃO' : 'CRÍTICO'}
                </div>
              </div>
              
              <div className="text-2xl font-bold text-primary dark:text-white mb-1">
                {metric.value.toFixed(metric.unit === 's' || metric.unit === 'ms' ? 1 : 0)}
                <span className="text-sm text-gray-500 ml-1">{metric.unit}</span>
              </div>
              
              <div className="text-sm text-gray-600 dark:text-gray-300">{metric.name}</div>
              
              <div className="mt-3 w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-500 ${
                    metric.status === 'critical' ? 'bg-red-500' :
                    metric.status === 'warning' ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                  style={{ 
                    width: `${Math.min(
                      (metric.value / metric.threshold.critical) * 100, 
                      100
                    )}%` 
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
