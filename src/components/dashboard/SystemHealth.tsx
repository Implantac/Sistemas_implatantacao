import React, { useState, useEffect } from 'react';
import { Server, Database, Wifi, HardDrive, Cpu, MemoryStick, Activity, AlertTriangle, CheckCircle } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface SystemMetric {
  name: string;
  value: number;
  unit: string;
  status: 'healthy' | 'warning' | 'critical';
  threshold: { warning: number; critical: number };
}

export const SystemHealth: React.FC = () => {
  const { showWarning, showError, showSuccess } = useToast();
  const [metrics, setMetrics] = useState<SystemMetric[]>([
    {
      name: 'CPU Usage',
      value: 45,
      unit: '%',
      status: 'healthy',
      threshold: { warning: 70, critical: 90 }
    },
    {
      name: 'Memory Usage',
      value: 62,
      unit: '%',
      status: 'healthy',
      threshold: { warning: 80, critical: 95 }
    },
    {
      name: 'Disk Usage',
      value: 78,
      unit: '%',
      status: 'warning',
      threshold: { warning: 75, critical: 90 }
    },
    {
      name: 'Network Latency',
      value: 12,
      unit: 'ms',
      status: 'healthy',
      threshold: { warning: 50, critical: 100 }
    },
    {
      name: 'Database Connections',
      value: 45,
      unit: 'conn',
      status: 'healthy',
      threshold: { warning: 80, critical: 95 }
    },
    {
      name: 'API Response Time',
      value: 120,
      unit: 'ms',
      status: 'healthy',
      threshold: { warning: 200, critical: 500 }
    }
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(prev => prev.map(metric => {
        const variation = (Math.random() - 0.5) * 10;
        let newValue = Math.max(0, metric.value + variation);
        
        // Ensure realistic bounds
        if (metric.unit === '%') {
          newValue = Math.min(100, newValue);
        } else if (metric.name === 'Network Latency') {
          newValue = Math.max(5, Math.min(200, newValue));
        } else if (metric.name === 'API Response Time') {
          newValue = Math.max(50, Math.min(1000, newValue));
        }

        let status: 'healthy' | 'warning' | 'critical' = 'healthy';
        if (newValue >= metric.threshold.critical) {
          status = 'critical';
        } else if (newValue >= metric.threshold.warning) {
          status = 'warning';
        }

        // Show alerts for status changes
        if (status === 'critical' && metric.status !== 'critical') {
          showError('Sistema Crítico', `${metric.name} atingiu nível crítico: ${newValue.toFixed(1)}${metric.unit}`);
        } else if (status === 'warning' && metric.status === 'healthy') {
          showWarning('Atenção Sistema', `${metric.name} requer atenção: ${newValue.toFixed(1)}${metric.unit}`);
        } else if (status === 'healthy' && metric.status !== 'healthy') {
          showSuccess('Sistema Normalizado', `${metric.name} voltou ao normal: ${newValue.toFixed(1)}${metric.unit}`);
        }
        return { ...metric, value: newValue, status };
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, [showError, showWarning, showSuccess]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'critical':
        return 'text-red-500';
      case 'warning':
        return 'text-yellow-500';
      default:
        return 'text-green-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'critical':
        return <AlertTriangle size={16} className="text-red-500" />;
      case 'warning':
        return <AlertTriangle size={16} className="text-yellow-500" />;
      default:
        return <CheckCircle size={16} className="text-green-500" />;
    }
  };

  const getMetricIcon = (name: string) => {
    if (name.includes('CPU')) return <Cpu size={20} />;
    if (name.includes('Memory')) return <MemoryStick size={20} />;
    if (name.includes('Disk')) return <HardDrive size={20} />;
    if (name.includes('Network')) return <Wifi size={20} />;
    if (name.includes('Database')) return <Database size={20} />;
    if (name.includes('API')) return <Server size={20} />;
    return <Activity size={20} />;
  };

  const healthyCount = metrics.filter(m => m.status === 'healthy').length;
  const warningCount = metrics.filter(m => m.status === 'warning').length;
  const criticalCount = metrics.filter(m => m.status === 'critical').length;

  const overallHealth = criticalCount > 0 ? 'critical' : warningCount > 0 ? 'warning' : 'healthy';

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className={`p-3 rounded-2xl shadow-lg ${
            overallHealth === 'healthy' ? 'bg-gradient-to-br from-green-500 to-green-600' :
            overallHealth === 'warning' ? 'bg-gradient-to-br from-yellow-500 to-yellow-600' :
            'bg-gradient-to-br from-red-500 to-red-600'
          }`}>
            <Server className="h-6 w-6 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Saúde do Sistema
            </h3>
            <div className="flex items-center space-x-4 mt-1">
              <div className="flex items-center space-x-1">
                <CheckCircle size={14} className="text-green-500" />
                <span className="text-sm text-green-600 font-medium">{healthyCount} Saudáveis</span>
              </div>
              {warningCount > 0 && (
                <div className="flex items-center space-x-1">
                  <AlertTriangle size={14} className="text-yellow-500" />
                  <span className="text-sm text-yellow-600 font-medium">{warningCount} Atenção</span>
                </div>
              )}
              {criticalCount > 0 && (
                <div className="flex items-center space-x-1">
                  <AlertTriangle size={14} className="text-red-500" />
                  <span className="text-sm text-red-600 font-medium">{criticalCount} Críticos</span>
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className={`px-4 py-2 rounded-xl font-semibold text-sm ${
          overallHealth === 'healthy' ? 'bg-green-100 text-green-800' :
          overallHealth === 'warning' ? 'bg-yellow-100 text-yellow-800' :
          'bg-red-100 text-red-800'
        }`}>
          {overallHealth === 'healthy' ? 'Sistema Saudável' :
           overallHealth === 'warning' ? 'Atenção Necessária' :
           'Intervenção Crítica'}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {metrics.map((metric) => (
          <div key={metric.name} className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-lg ${getStatusColor(metric.status)} bg-gray-100 dark:bg-gray-600`}>
                  {getMetricIcon(metric.name)}
                </div>
                <span className="font-semibold text-primary dark:text-white">{metric.name}</span>
              </div>
              {getStatusIcon(metric.status)}
            </div>

            <div className="mb-4">
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-bold text-primary dark:text-white">
                  {metric.value.toFixed(metric.unit === 'ms' ? 0 : 1)}
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-400">{metric.unit}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-500 ${
                    metric.status === 'critical' ? 'bg-red-500' :
                    metric.status === 'warning' ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                  style={{ 
                    width: `${Math.min(
                      (metric.value / (metric.unit === '%' ? 100 : metric.threshold.critical)) * 100, 
                      100
                    )}%` 
                  }}
                />
              </div>
              
              <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                <span>0</span>
                <span className="text-yellow-600">⚠ {metric.threshold.warning}{metric.unit}</span>
                <span className="text-red-600">🚨 {metric.threshold.critical}{metric.unit}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* System Alerts */}
      {(warningCount > 0 || criticalCount > 0) && (
        <div className="mt-8 p-6 bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 border-2 border-red-200 dark:border-red-700 rounded-2xl">
          <div className="flex items-center space-x-3 mb-4">
            <AlertTriangle size={24} className="text-red-500" />
            <h4 className="text-lg font-bold text-red-800 dark:text-red-300">Alertas do Sistema</h4>
          </div>
          
          <div className="space-y-2">
            {metrics.filter(m => m.status !== 'healthy').map((metric) => (
              <div key={metric.name} className="flex items-center justify-between text-sm">
                <span className="text-red-700 dark:text-red-300 font-medium">
                  {metric.name}: {metric.value.toFixed(1)}{metric.unit}
                </span>
                <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                  metric.status === 'critical' ? 'bg-red-200 text-red-800' : 'bg-yellow-200 text-yellow-800'
                }`}>
                  {metric.status === 'critical' ? 'CRÍTICO' : 'ATENÇÃO'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};