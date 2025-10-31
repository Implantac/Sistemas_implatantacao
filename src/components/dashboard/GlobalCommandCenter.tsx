import React, { useState, useEffect } from 'react';
import { Command, Globe, Activity, Shield, Zap, Target, Users, BarChart3, AlertTriangle, CheckCircle, Server, Database, Wifi } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useRealTimeData } from '../../hooks/useRealTimeData';

interface GlobalMetric {
  region: string;
  activeUsers: number;
  systemLoad: number;
  responseTime: number;
  uptime: number;
  incidents: number;
  status: 'healthy' | 'warning' | 'critical';
  dataCenter: string;
  latency: number;
}

interface SystemAlert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  region: string;
  timestamp: string;
  acknowledged: boolean;
  autoResolved: boolean;
}

export const GlobalCommandCenter: React.FC = () => {
  const { showInfo, showSuccess, showWarning } = useToast();
  const { metrics, isConnected } = useRealTimeData();
  
  const [globalMetrics, setGlobalMetrics] = useState<GlobalMetric[]>([
    {
      region: 'Brasil (São Paulo)',
      activeUsers: 247,
      systemLoad: 67,
      responseTime: 120,
      uptime: 99.8,
      incidents: 0,
      status: 'healthy',
      dataCenter: 'AWS SA-EAST-1',
      latency: 12
    },
    {
      region: 'EUA (Virginia)',
      activeUsers: 156,
      systemLoad: 45,
      responseTime: 89,
      uptime: 99.9,
      incidents: 0,
      status: 'healthy',
      dataCenter: 'AWS US-EAST-1',
      latency: 8
    },
    {
      region: 'Europa (Frankfurt)',
      activeUsers: 89,
      systemLoad: 78,
      responseTime: 145,
      uptime: 99.7,
      incidents: 1,
      status: 'warning',
      dataCenter: 'AWS EU-CENTRAL-1',
      latency: 25
    },
    {
      region: 'Ásia (Singapura)',
      activeUsers: 134,
      systemLoad: 52,
      responseTime: 98,
      uptime: 99.9,
      incidents: 0,
      status: 'healthy',
      dataCenter: 'AWS AP-SOUTHEAST-1',
      latency: 18
    }
  ]);

  const [systemAlerts, setSystemAlerts] = useState<SystemAlert[]>([
    {
      id: '1',
      severity: 'warning',
      title: 'Alta Latência Detectada',
      message: 'Latência acima do normal na região Europa (Frankfurt) - 25ms vs 15ms esperado',
      region: 'Europa',
      timestamp: new Date().toISOString(),
      acknowledged: false,
      autoResolved: false
    },
    {
      id: '2',
      severity: 'info',
      title: 'Manutenção Programada',
      message: 'Manutenção programada para 02:00 UTC na região Brasil - Duração estimada: 30 minutos',
      region: 'Brasil',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      acknowledged: true,
      autoResolved: false
    },
    {
      id: '3',
      severity: 'critical',
      title: 'Pico de Tráfego',
      message: 'Tráfego 300% acima do normal detectado - Auto-scaling ativado',
      region: 'Brasil',
      timestamp: new Date(Date.now() - 1800000).toISOString(),
      acknowledged: true,
      autoResolved: true
    }
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setGlobalMetrics(prev => prev.map(region => {
        const newLoad = Math.max(30, Math.min(95, region.systemLoad + (Math.random() - 0.5) * 10));
        const newLatency = Math.max(5, Math.min(50, region.latency + (Math.random() - 0.5) * 5));
        
        return {
          ...region,
          activeUsers: Math.max(50, Math.min(500, region.activeUsers + (Math.random() - 0.5) * 20)),
          systemLoad: newLoad,
          responseTime: Math.max(50, Math.min(300, region.responseTime + (Math.random() - 0.5) * 30)),
          uptime: Math.max(99, Math.min(100, region.uptime + (Math.random() - 0.5) * 0.1)),
          latency: newLatency,
          status: newLoad > 85 ? 'critical' : newLoad > 70 ? 'warning' : 'healthy'
        };
      }));
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: GlobalMetric['status']) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-500';
      case 'warning':
        return 'bg-yellow-500';
      case 'critical':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getSeverityColor = (severity: SystemAlert['severity']) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-700';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-700';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-700';
    }
  };

  const acknowledgeAlert = (alertId: string) => {
    setSystemAlerts(prev => prev.map(alert => 
      alert.id === alertId ? { ...alert, acknowledged: true } : alert
    ));
    showSuccess('Alerta Confirmado', 'Alerta marcado como reconhecido');
  };

  const totalUsers = globalMetrics.reduce((sum, region) => sum + region.activeUsers, 0);
  const avgResponseTime = globalMetrics.reduce((sum, region) => sum + region.responseTime, 0) / globalMetrics.length;
  const healthyRegions = globalMetrics.filter(r => r.status === 'healthy').length;
  const unacknowledgedAlerts = systemAlerts.filter(a => !a.acknowledged).length;

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl p-8 relative overflow-hidden">
      {/* Premium Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-purple-500/5 to-pink-500/5"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-blue-400/10 to-transparent rounded-full blur-3xl animate-pulse"></div>
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-3xl flex items-center justify-center shadow-2xl animate-glow">
              <Command size={32} className="text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                Global Command Center
              </h2>
              <p className="text-gray-600 dark:text-gray-300 text-lg font-medium">
                Monitoramento global em tempo real • {totalUsers.toLocaleString()} usuários ativos
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className={`px-4 py-2 rounded-xl font-bold text-white shadow-lg ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-white' : 'bg-white'} animate-pulse`}></div>
                <span>{isConnected ? 'ONLINE' : 'OFFLINE'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Global Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-6 rounded-2xl border border-blue-200/50 dark:border-blue-700/50 shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Usuários Globais</p>
                <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">{totalUsers.toLocaleString()}</p>
              </div>
              <Users size={32} className="text-blue-500" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-6 rounded-2xl border border-green-200/50 dark:border-green-700/50 shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider">Regiões Saudáveis</p>
                <p className="text-3xl font-bold text-green-900 dark:text-green-100">{healthyRegions}/4</p>
              </div>
              <Globe size={32} className="text-green-500" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 p-6 rounded-2xl border border-purple-200/50 dark:border-purple-700/50 shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">Tempo Resposta</p>
                <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">{Math.round(avgResponseTime)}ms</p>
              </div>
              <Activity size={32} className="text-purple-500" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 p-6 rounded-2xl border border-orange-200/50 dark:border-orange-700/50 shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wider">Alertas Ativos</p>
                <p className="text-3xl font-bold text-orange-900 dark:text-orange-100">{unacknowledgedAlerts}</p>
              </div>
              <AlertTriangle size={32} className="text-orange-500" />
            </div>
          </div>
        </div>

        {/* Regional Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {globalMetrics.map((region) => (
            <div key={region.region} className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm p-6 rounded-2xl border border-gray-200/50 dark:border-gray-600/50 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-bold text-primary dark:text-white">{region.region}</h4>
                <div className={`w-4 h-4 rounded-full ${getStatusColor(region.status)} animate-pulse`}></div>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-300">Data Center:</span>
                  <span className="font-bold text-primary dark:text-white text-xs">{region.dataCenter}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-300">Usuários:</span>
                  <span className="font-bold text-primary dark:text-white">{region.activeUsers}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-300">Carga:</span>
                  <span className="font-bold text-primary dark:text-white">{Math.round(region.systemLoad)}%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-300">Latência:</span>
                  <span className="font-bold text-primary dark:text-white">{Math.round(region.latency)}ms</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-300">Uptime:</span>
                  <span className="font-bold text-green-600">{region.uptime.toFixed(1)}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* System Alerts */}
        <div className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-600/50 shadow-lg p-6">
          <div className="flex items-center space-x-3 mb-6">
            <Shield size={24} className="text-red-500" />
            <h3 className="text-xl font-bold text-primary dark:text-white">Alertas do Sistema</h3>
            {unacknowledgedAlerts > 0 && (
              <span className="bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold animate-pulse">
                {unacknowledgedAlerts} Novos
              </span>
            )}
          </div>

          <div className="space-y-3">
            {systemAlerts.map((alert) => (
              <div key={alert.id} className={`p-4 rounded-xl border ${getSeverityColor(alert.severity)} ${!alert.acknowledged ? 'shadow-lg' : 'opacity-75'}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <h4 className="font-semibold text-primary dark:text-white">{alert.title}</h4>
                      <span className="text-xs bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full">
                        {alert.region}
                      </span>
                      {alert.autoResolved && (
                        <span className="text-xs bg-green-200 dark:bg-green-800 text-green-700 dark:text-green-300 px-2 py-1 rounded-full">
                          Auto-resolvido
                        </span>
                      )}
                    </div>
                    <p className="text-gray-600 dark:text-gray-300 mb-2">{alert.message}</p>
                    <div className="text-xs text-gray-500">
                      {new Date(alert.timestamp).toLocaleString('pt-BR')}
                    </div>
                  </div>
                  
                  {!alert.acknowledged && (
                    <button
                      onClick={() => acknowledgeAlert(alert.id)}
                      className="bg-blue-500 text-white px-3 py-1 rounded-lg hover:bg-blue-600 transition-colors text-sm"
                    >
                      Reconhecer
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Infrastructure Overview */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-6 rounded-2xl border border-blue-200/50 dark:border-blue-700/50">
            <div className="flex items-center space-x-3 mb-4">
              <Server size={24} className="text-blue-600" />
              <h4 className="text-lg font-bold text-blue-900 dark:text-blue-100">Servidores</h4>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-blue-700 dark:text-blue-300">Total:</span>
                <span className="font-bold text-blue-900 dark:text-blue-100">24 instâncias</span>
              </div>
              <div className="flex justify-between">
                <span className="text-blue-700 dark:text-blue-300">Ativos:</span>
                <span className="font-bold text-green-600">23 online</span>
              </div>
              <div className="flex justify-between">
                <span className="text-blue-700 dark:text-blue-300">Auto-scaling:</span>
                <span className="font-bold text-blue-900 dark:text-blue-100">Ativo</span>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-6 rounded-2xl border border-green-200/50 dark:border-green-700/50">
            <div className="flex items-center space-x-3 mb-4">
              <Database size={24} className="text-green-600" />
              <h4 className="text-lg font-bold text-green-900 dark:text-green-100">Banco de Dados</h4>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-green-700 dark:text-green-300">Conexões:</span>
                <span className="font-bold text-green-900 dark:text-green-100">156/500</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700 dark:text-green-300">Queries/min:</span>
                <span className="font-bold text-green-900 dark:text-green-100">2.4k</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700 dark:text-green-300">Replicação:</span>
                <span className="font-bold text-green-600">Sincronizada</span>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 p-6 rounded-2xl border border-purple-200/50 dark:border-purple-700/50">
            <div className="flex items-center space-x-3 mb-4">
              <Wifi size={24} className="text-purple-600" />
              <h4 className="text-lg font-bold text-purple-900 dark:text-purple-100">Rede</h4>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-purple-700 dark:text-purple-300">Bandwidth:</span>
                <span className="font-bold text-purple-900 dark:text-purple-100">8.5 Gbps</span>
              </div>
              <div className="flex justify-between">
                <span className="text-purple-700 dark:text-purple-300">CDN Hits:</span>
                <span className="font-bold text-purple-900 dark:text-purple-100">94.2%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-purple-700 dark:text-purple-300">DDoS Protection:</span>
                <span className="font-bold text-green-600">Ativo</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};