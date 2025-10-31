import React, { useState, useEffect } from 'react';
import { Activity, Cpu, HardDrive, Wifi, Server, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';

const PerformanceMonitor = () => {
  const [metrics, setMetrics] = useState({
    cpu: 45,
    memory: 62,
    disk: 38,
    network: 78,
    uptime: 99.8,
    responseTime: 120
  });

  const [alerts, setAlerts] = useState([
    { id: 1, type: 'warning', message: 'Uso de memória acima de 60%', time: '5 min atrás' },
    { id: 2, type: 'info', message: 'Backup concluído com sucesso', time: '2h atrás' },
    { id: 3, type: 'success', message: 'Sistema otimizado automaticamente', time: '4h atrás' }
  ]);

  // Simular atualizações em tempo real
  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(prev => ({
        ...prev,
        cpu: Math.max(20, Math.min(80, prev.cpu + (Math.random() - 0.5) * 10)),
        memory: Math.max(30, Math.min(90, prev.memory + (Math.random() - 0.5) * 8)),
        network: Math.max(40, Math.min(100, prev.network + (Math.random() - 0.5) * 15)),
        responseTime: Math.max(80, Math.min(200, prev.responseTime + (Math.random() - 0.5) * 20))
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (value: number, thresholds: { warning: number; critical: number }) => {
    if (value >= thresholds.critical) return 'text-red-600 bg-red-100';
    if (value >= thresholds.warning) return 'text-yellow-600 bg-yellow-100';
    return 'text-green-600 bg-green-100';
  };

  const getProgressColor = (value: number, thresholds: { warning: number; critical: number }) => {
    if (value >= thresholds.critical) return 'bg-red-500';
    if (value >= thresholds.warning) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const MetricCard = ({ title, value, unit, icon: Icon, thresholds, description }: any) => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Icon className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="font-medium text-gray-900">{title}</h3>
            <p className="text-sm text-gray-500">{description}</p>
          </div>
        </div>
        <span className={`px-2.5 py-1 rounded-full text-sm font-medium ${getStatusColor(value, thresholds)}`}>
          {value}{unit}
        </span>
      </div>
      
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all duration-500 ${getProgressColor(value, thresholds)}`}
          style={{ width: `${Math.min(100, value)}%` }}
        ></div>
      </div>
    </div>
  );

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Monitor de Performance</h1>
          <p className="text-gray-600">Acompanhe a performance do sistema em tempo real</p>
        </div>

        {/* Status Geral */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-green-100 rounded-lg">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Sistema Operacional</h2>
                <p className="text-gray-600">Todos os serviços funcionando normalmente</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-green-600">{metrics.uptime}%</p>
              <p className="text-sm text-gray-500">Uptime</p>
            </div>
          </div>
        </div>

        {/* Métricas Principais */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <MetricCard
            title="CPU"
            value={metrics.cpu.toFixed(1)}
            unit="%"
            icon={Cpu}
            thresholds={{ warning: 70, critical: 85 }}
            description="Processamento"
          />
          
          <MetricCard
            title="Memória"
            value={metrics.memory.toFixed(1)}
            unit="%"
            icon={Activity}
            thresholds={{ warning: 75, critical: 90 }}
            description="RAM utilizada"
          />
          
          <MetricCard
            title="Disco"
            value={metrics.disk}
            unit="%"
            icon={HardDrive}
            thresholds={{ warning: 80, critical: 95 }}
            description="Armazenamento"
          />
          
          <MetricCard
            title="Rede"
            value={metrics.network.toFixed(1)}
            unit="%"
            icon={Wifi}
            thresholds={{ warning: 85, critical: 95 }}
            description="Largura de banda"
          />
          
          <MetricCard
            title="Tempo de Resposta"
            value={metrics.responseTime.toFixed(0)}
            unit="ms"
            icon={TrendingUp}
            thresholds={{ warning: 150, critical: 200 }}
            description="Latência média"
          />
          
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Server className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Serviços</h3>
                <p className="text-sm text-gray-500">Status dos serviços</p>
              </div>
            </div>
            
            <div className="space-y-2">
              {[
                { name: 'API Gateway', status: 'online' },
                { name: 'Database', status: 'online' },
                { name: 'Cache Redis', status: 'online' },
                { name: 'File Storage', status: 'warning' }
              ].map((service, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">{service.name}</span>
                  <span className={`w-2 h-2 rounded-full ${
                    service.status === 'online' ? 'bg-green-500' : 
                    service.status === 'warning' ? 'bg-yellow-500' : 'bg-red-500'
                  }`}></span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Gráfico de Performance */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Performance nas Últimas 24h</h2>
          
          <div className="h-64 flex items-end justify-between space-x-2">
            {Array.from({ length: 24 }, (_, i) => {
              const height = Math.random() * 80 + 20;
              return (
                <div key={i} className="flex-1 bg-blue-100 rounded-t-sm relative group cursor-pointer hover:bg-blue-200 transition-colors">
                  <div 
                    className="bg-blue-500 rounded-t-sm transition-all duration-300"
                    style={{ height: `${height}%` }}
                  ></div>
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity">
                    {23 - i}h: {height.toFixed(0)}%
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="flex justify-between text-sm text-gray-500 mt-2">
            <span>24h atrás</span>
            <span>12h atrás</span>
            <span>Agora</span>
          </div>
        </div>

        {/* Alertas e Logs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Alertas Recentes</h2>
            
            <div className="space-y-4">
              {alerts.map((alert) => (
                <div key={alert.id} className="flex items-start space-x-3 p-3 rounded-lg bg-gray-50">
                  <div className={`p-1 rounded-full ${
                    alert.type === 'warning' ? 'bg-yellow-100' :
                    alert.type === 'success' ? 'bg-green-100' : 'bg-blue-100'
                  }`}>
                    {alert.type === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-yellow-600" />
                    ) : alert.type === 'success' ? (
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    ) : (
                      <Activity className="w-4 h-4 text-blue-600" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-900">{alert.message}</p>
                    <p className="text-xs text-gray-500 mt-1">{alert.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Estatísticas do Sistema</h2>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Usuários Online</span>
                <span className="font-semibold text-gray-900">24</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Requisições/min</span>
                <span className="font-semibold text-gray-900">1,247</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Dados Processados</span>
                <span className="font-semibold text-gray-900">2.4 GB</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Último Backup</span>
                <span className="font-semibold text-gray-900">02:00 hoje</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Versão do Sistema</span>
                <span className="font-semibold text-gray-900">v2.4.1</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PerformanceMonitor;