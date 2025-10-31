import React, { useState, useEffect } from 'react';
import { Activity, Wifi, Server, Database, AlertTriangle, CheckCircle, Zap } from 'lucide-react';

export const RealTimeMonitor: React.FC = () => {
  const [systemStatus, setSystemStatus] = useState({
    api: { status: 'online', responseTime: 120, uptime: 99.8 },
    database: { status: 'online', connections: 45, queries: 1250 },
    cache: { status: 'online', hitRate: 94.2, memory: 67 },
    storage: { status: 'online', usage: 78, available: 2.4 }
  });

  const [networkMetrics, setNetworkMetrics] = useState({
    bandwidth: 85,
    latency: 12,
    packets: 99.7,
    errors: 0.1
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setSystemStatus(prev => ({
        api: {
          ...prev.api,
          responseTime: Math.max(50, Math.min(300, prev.api.responseTime + (Math.random() - 0.5) * 20)),
          uptime: Math.max(98, Math.min(100, prev.api.uptime + (Math.random() - 0.5) * 0.1))
        },
        database: {
          ...prev.database,
          connections: Math.max(20, Math.min(100, prev.database.connections + (Math.random() - 0.5) * 10)),
          queries: prev.database.queries + Math.floor(Math.random() * 50)
        },
        cache: {
          ...prev.cache,
          hitRate: Math.max(85, Math.min(99, prev.cache.hitRate + (Math.random() - 0.5) * 2)),
          memory: Math.max(40, Math.min(90, prev.cache.memory + (Math.random() - 0.5) * 5))
        },
        storage: {
          ...prev.storage,
          usage: Math.max(60, Math.min(95, prev.storage.usage + (Math.random() - 0.5) * 2))
        }
      }));

      setNetworkMetrics(prev => ({
        bandwidth: Math.max(60, Math.min(100, prev.bandwidth + (Math.random() - 0.5) * 10)),
        latency: Math.max(5, Math.min(50, prev.latency + (Math.random() - 0.5) * 5)),
        packets: Math.max(95, Math.min(100, prev.packets + (Math.random() - 0.5) * 1)),
        errors: Math.max(0, Math.min(5, prev.errors + (Math.random() - 0.5) * 0.5))
      }));
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    return status === 'online' ? 'text-green-500' : 'text-red-500';
  };

  const getStatusIcon = (status: string) => {
    return status === 'online' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />;
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl shadow-lg">
          <Activity className="h-6 w-6 text-white" />
        </div>
        <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          Monitor em Tempo Real
        </h3>
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-sm text-green-600 font-medium">Sistema Online</span>
        </div>
      </div>

      {/* System Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Server size={20} className="text-blue-600" />
              <span className="font-semibold text-primary dark:text-white">API</span>
            </div>
            <div className={`flex items-center space-x-1 ${getStatusColor(systemStatus.api.status)}`}>
              {getStatusIcon(systemStatus.api.status)}
              <span className="text-sm font-medium capitalize">{systemStatus.api.status}</span>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-300">Resposta:</span>
              <span className="font-bold text-primary dark:text-white">{systemStatus.api.responseTime.toFixed(0)}ms</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-300">Uptime:</span>
              <span className="font-bold text-green-600">{systemStatus.api.uptime.toFixed(1)}%</span>
            </div>
          </div>
        </div>

        <div className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Database size={20} className="text-green-600" />
              <span className="font-semibold text-primary dark:text-white">Database</span>
            </div>
            <div className={`flex items-center space-x-1 ${getStatusColor(systemStatus.database.status)}`}>
              {getStatusIcon(systemStatus.database.status)}
              <span className="text-sm font-medium capitalize">{systemStatus.database.status}</span>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-300">Conexões:</span>
              <span className="font-bold text-primary dark:text-white">{systemStatus.database.connections}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-300">Queries:</span>
              <span className="font-bold text-blue-600">{systemStatus.database.queries.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Zap size={20} className="text-purple-600" />
              <span className="font-semibold text-primary dark:text-white">Cache</span>
            </div>
            <div className={`flex items-center space-x-1 ${getStatusColor(systemStatus.cache.status)}`}>
              {getStatusIcon(systemStatus.cache.status)}
              <span className="text-sm font-medium capitalize">{systemStatus.cache.status}</span>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-300">Hit Rate:</span>
              <span className="font-bold text-purple-600">{systemStatus.cache.hitRate.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-300">Memória:</span>
              <span className="font-bold text-primary dark:text-white">{systemStatus.cache.memory}%</span>
            </div>
          </div>
        </div>

        <div className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Wifi size={20} className="text-orange-600" />
              <span className="font-semibold text-primary dark:text-white">Rede</span>
            </div>
            <div className="flex items-center space-x-1 text-green-500">
              <CheckCircle size={16} />
              <span className="text-sm font-medium">Estável</span>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-300">Latência:</span>
              <span className="font-bold text-primary dark:text-white">{networkMetrics.latency.toFixed(0)}ms</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-300">Pacotes:</span>
              <span className="font-bold text-green-600">{networkMetrics.packets.toFixed(1)}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Real-time Activity Feed */}
      <div className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
        <h4 className="text-lg font-semibold text-primary dark:text-white mb-4">Atividade em Tempo Real</h4>
        <div className="space-y-3 max-h-40 overflow-y-auto">
          <div className="flex items-center space-x-3 text-sm">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-gray-600 dark:text-gray-300">Usuário logou no sistema</span>
            <span className="text-xs text-gray-500">agora</span>
          </div>
          <div className="flex items-center space-x-3 text-sm">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
            <span className="text-gray-600 dark:text-gray-300">Tarefa atualizada no projeto Hospital Santa Maria</span>
            <span className="text-xs text-gray-500">2min atrás</span>
          </div>
          <div className="flex items-center space-x-3 text-sm">
            <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
            <span className="text-gray-600 dark:text-gray-300">Novo risco identificado</span>
            <span className="text-xs text-gray-500">5min atrás</span>
          </div>
          <div className="flex items-center space-x-3 text-sm">
            <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
            <span className="text-gray-600 dark:text-gray-300">Relatório gerado automaticamente</span>
            <span className="text-xs text-gray-500">8min atrás</span>
          </div>
        </div>
      </div>
    </div>
  );
};