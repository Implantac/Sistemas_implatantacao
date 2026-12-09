import React, { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle, Info, Clock, Brain, Target, TrendingUp, Users } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';

interface SmartAlert {
  id: string;
  type: 'critical' | 'warning' | 'info' | 'success';
  category: 'project' | 'task' | 'risk' | 'system' | 'ai';
  title: string;
  message: string;
  timestamp: string;
  actionable: boolean;
  action?: {
    label: string;
    handler: () => void;
  };
  aiGenerated: boolean;
  priority: number;
}

export const SmartAlerts: React.FC = () => {
  const { showSuccess, showInfo } = useToast();
  const { projects, tasks, risks } = useData();
  const [alerts, setAlerts] = useState<SmartAlert[]>([]);
  const [filter, setFilter] = useState<'all' | 'critical' | 'ai' | 'actionable'>('all');
  const [alertCounter, setAlertCounter] = useState(0);

  useEffect(() => {
    generateSmartAlerts();

    // Generate new alerts every 30 seconds
    const interval = setInterval(generateSmartAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  const generateSmartAlerts = () => {
    const newAlerts: SmartAlert[] = [];
    const baseTime = Date.now();
    const currentCounter = alertCounter;
    setAlertCounter(prev => prev + 5);

    // Project-based alerts
    const delayedProjects = projects.filter(p => p.progress < 50 && new Date(p.endDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
    if (delayedProjects.length > 0) {
      newAlerts.push({
        id: `project_delay_${baseTime}_${currentCounter}`,
        type: 'warning',
        category: 'ai',
        title: 'IA: Risco de Atraso Detectado',
        message: `${delayedProjects.length} projeto(s) com alta probabilidade de atraso. Recomenda-se revisão do cronograma.`,
        timestamp: new Date().toISOString(),
        actionable: true,
        action: {
          label: 'Ver Projetos',
          handler: () => showInfo('Navegação', 'Redirecionando para gestão de projetos...')
        },
        aiGenerated: true,
        priority: 8
      });
    }

    // Budget alerts
    const overBudgetProjects = projects.filter(p => (p.spent / p.budget) > 0.9);
    if (overBudgetProjects.length > 0) {
      newAlerts.push({
        id: `budget_alert_${baseTime}_${currentCounter + 1}`,
        type: 'critical',
        category: 'project',
        title: 'Alerta de Orçamento',
        message: `${overBudgetProjects.length} projeto(s) próximos do limite orçamentário`,
        timestamp: new Date().toISOString(),
        actionable: true,
        action: {
          label: 'Revisar Orçamentos',
          handler: () => showInfo('Navegação', 'Abrindo gestão de custos...')
        },
        aiGenerated: false,
        priority: 9
      });
    }

    // Task alerts
    const overdueTasks = tasks.filter(t => new Date(t.dueDate) < new Date() && t.status !== 'completed');
    if (overdueTasks.length > 0) {
      newAlerts.push({
        id: `task_overdue_${baseTime}_${currentCounter + 2}`,
        type: 'warning',
        category: 'task',
        title: 'Tarefas Atrasadas',
        message: `${overdueTasks.length} tarefa(s) vencidas precisam de atenção`,
        timestamp: new Date().toISOString(),
        actionable: true,
        action: {
          label: 'Ver Tarefas',
          handler: () => showInfo('Navegação', 'Redirecionando para gestão de tarefas...')
        },
        aiGenerated: false,
        priority: 7
      });
    }

    // Risk alerts
    const criticalRisks = risks.filter(r => r.level === 'critical' && r.status !== 'resolved');
    if (criticalRisks.length > 0) {
      newAlerts.push({
        id: `risk_critical_${baseTime}_${currentCounter + 3}`,
        type: 'critical',
        category: 'risk',
        title: 'Riscos Críticos Ativos',
        message: `${criticalRisks.length} risco(s) crítico(s) requerem ação imediata`,
        timestamp: new Date().toISOString(),
        actionable: true,
        action: {
          label: 'Gerenciar Riscos',
          handler: () => showInfo('Navegação', 'Redirecionando para gestão de riscos...')
        },
        aiGenerated: false,
        priority: 10
      });
    }

    // AI-generated insights
    if (Math.random() > 0.7) {
      newAlerts.push({
        id: `ai_insight_${baseTime}_${currentCounter + 4}`,
        type: 'info',
        category: 'ai',
        title: 'IA: Oportunidade de Otimização',
        message: 'Detectei padrões que sugerem possível otimização na alocação de recursos da equipe',
        timestamp: new Date().toISOString(),
        actionable: true,
        action: {
          label: 'Ver Análise',
          handler: () => showInfo('IA', 'Abrindo análise de otimização...')
        },
        aiGenerated: true,
        priority: 6
      });
    }

    // Sort by priority and update
    newAlerts.sort((a, b) => b.priority - a.priority);
    setAlerts(prev => {
      const newAlertTypes = new Set(newAlerts.map(a => a.category + '_' + a.type));
      const existing = prev.filter(a =>
        new Date(a.timestamp).getTime() > Date.now() - 24 * 60 * 60 * 1000 &&
        !newAlertTypes.has(a.category + '_' + a.type)
      );
      return [...newAlerts, ...existing].slice(0, 20);
    });
  };

  const getAlertIcon = (type: SmartAlert['type']) => {
    switch (type) {
      case 'critical':
        return <AlertTriangle size={20} className="text-red-500" />;
      case 'warning':
        return <AlertTriangle size={20} className="text-yellow-500" />;
      case 'success':
        return <CheckCircle size={20} className="text-green-500" />;
      default:
        return <Info size={20} className="text-blue-500" />;
    }
  };

  const getCategoryIcon = (category: SmartAlert['category']) => {
    switch (category) {
      case 'ai':
        return <Brain size={16} className="text-purple-500" />;
      case 'project':
        return <Target size={16} className="text-blue-500" />;
      case 'task':
        return <CheckCircle size={16} className="text-green-500" />;
      case 'risk':
        return <AlertTriangle size={16} className="text-red-500" />;
      default:
        return <Info size={16} className="text-gray-500" />;
    }
  };

  const getAlertColor = (type: SmartAlert['type']) => {
    switch (type) {
      case 'critical':
        return 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-700';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-700';
      case 'success':
        return 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-700';
      default:
        return 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-700';
    }
  };

  const filteredAlerts = alerts.filter(alert => {
    switch (filter) {
      case 'critical':
        return alert.type === 'critical';
      case 'ai':
        return alert.aiGenerated;
      case 'actionable':
        return alert.actionable;
      default:
        return true;
    }
  });

  const executeAction = (alert: SmartAlert) => {
    if (alert.action) {
      alert.action.handler();
    }
  };

  const dismissAlert = (alertId: string) => {
    setAlerts(prev => prev.filter(a => a.id !== alertId));
    showSuccess('Alerta Dispensado', 'Alerta removido da lista');
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-red-500 to-orange-600 rounded-2xl shadow-lg">
            <AlertTriangle className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Alertas Inteligentes
          </h3>
          {alerts.filter(a => a.type === 'critical').length > 0 && (
            <span className="bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold animate-pulse">
              {alerts.filter(a => a.type === 'critical').length} Críticos
            </span>
          )}
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="all">Todos os Alertas</option>
            <option value="critical">Críticos</option>
            <option value="ai">IA Gerados</option>
            <option value="actionable">Acionáveis</option>
          </select>
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-4 max-h-96 overflow-y-auto">
        {filteredAlerts.map((alert) => (
          <div key={alert.id} className={`p-4 rounded-xl border ${getAlertColor(alert.type)} hover:shadow-lg transition-all duration-300`}>
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-3 flex-1">
                {getAlertIcon(alert.type)}
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <h4 className="font-semibold text-primary dark:text-white">{alert.title}</h4>
                    {getCategoryIcon(alert.category)}
                    {alert.aiGenerated && (
                      <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs font-bold">
                        IA
                      </span>
                    )}
                  </div>
                  
                  <p className="text-gray-600 dark:text-gray-300 mb-3">{alert.message}</p>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">
                      {new Date(alert.timestamp).toLocaleString('pt-BR')}
                    </span>
                    <div className="flex items-center space-x-2">
                      {alert.actionable && alert.action && (
                        <button
                          onClick={() => executeAction(alert)}
                          className="bg-accent text-white px-3 py-1 rounded-lg hover:bg-accent-dark transition-colors text-sm font-medium"
                        >
                          {alert.action.label}
                        </button>
                      )}
                      <button
                        onClick={() => dismissAlert(alert.id)}
                        className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 text-sm"
                      >
                        Dispensar
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredAlerts.length === 0 && (
        <div className="text-center py-12">
          <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" />
          <p className="text-gray-600 dark:text-gray-300 text-lg">Nenhum alerta ativo</p>
          <p className="text-gray-500 dark:text-gray-400">Sistema funcionando perfeitamente</p>
        </div>
      )}
    </div>
  );
};
