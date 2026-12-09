import { useState, useEffect } from 'react';

interface RealTimeMetrics {
  activeUsers: number;
  systemLoad: number;
  responseTime: number;
  uptime: number;
  memoryUsage: number;
  diskUsage: number;
  networkLatency: number;
  apiCalls: number;
}

export const useRealTimeData = () => {
  const [metrics, setMetrics] = useState<RealTimeMetrics>({
    activeUsers: 24,
    systemLoad: 67,
    responseTime: 1.2,
    uptime: 99.8,
    memoryUsage: 62,
    diskUsage: 78,
    networkLatency: 12,
    apiCalls: 1250
  });

  const [isConnected, setIsConnected] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(prev => ({
        activeUsers: Math.max(15, Math.min(50, prev.activeUsers + (Math.random() - 0.5) * 4)),
        systemLoad: Math.max(30, Math.min(90, prev.systemLoad + (Math.random() - 0.5) * 10)),
        responseTime: Math.max(0.5, Math.min(3.0, prev.responseTime + (Math.random() - 0.5) * 0.3)),
        uptime: Math.max(98, Math.min(100, prev.uptime + (Math.random() - 0.5) * 0.1)),
        memoryUsage: Math.max(40, Math.min(90, prev.memoryUsage + (Math.random() - 0.5) * 5)),
        diskUsage: Math.max(60, Math.min(95, prev.diskUsage + (Math.random() - 0.5) * 2)),
        networkLatency: Math.max(5, Math.min(50, prev.networkLatency + (Math.random() - 0.5) * 5)),
        apiCalls: prev.apiCalls + Math.floor(Math.random() * 50)
      }));
    }, 2000);

    // Simula o status da conexão
    const connectionInterval = setInterval(() => {
      setIsConnected(Math.random() > 0.05); // 95% uptime
    }, 10000);

    return () => {
      clearInterval(interval);
      clearInterval(connectionInterval);
    };
  }, []);

  const getHealthStatus = () => {
    const criticalThresholds = {
      systemLoad: 85,
      memoryUsage: 85,
      diskUsage: 90,
      responseTime: 2.0,
      networkLatency: 40
    };

    const warningThresholds = {
      systemLoad: 70,
      memoryUsage: 70,
      diskUsage: 80,
      responseTime: 1.5,
      networkLatency: 25
    };

    let status: 'healthy' | 'warning' | 'critical' = 'healthy';

    if (
      metrics.systemLoad >= criticalThresholds.systemLoad ||
      metrics.memoryUsage >= criticalThresholds.memoryUsage ||
      metrics.diskUsage >= criticalThresholds.diskUsage ||
      metrics.responseTime >= criticalThresholds.responseTime ||
      metrics.networkLatency >= criticalThresholds.networkLatency
    ) {
      status = 'critical';
    } else if (
      metrics.systemLoad >= warningThresholds.systemLoad ||
      metrics.memoryUsage >= warningThresholds.memoryUsage ||
      metrics.diskUsage >= warningThresholds.diskUsage ||
      metrics.responseTime >= warningThresholds.responseTime ||
      metrics.networkLatency >= warningThresholds.networkLatency
    ) {
      status = 'warning';
    }

    return status;
  };

  return {
    metrics,
    isConnected,
    healthStatus: getHealthStatus()
  };
};
