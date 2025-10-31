import React, { useState, useEffect } from 'react';
import { Bell, Brain, Target, AlertTriangle, CheckCircle, Clock, TrendingUp, Users } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';

interface SmartNotification {
  id: string;
  type: 'ai_insight' | 'deadline_alert' | 'performance_alert' | 'risk_alert' | 'opportunity';
  priority: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  actionable: boolean;
  action?: {
    label: string;
    handler: () => void;
  };
  metadata: Record<string, any>;
  timestamp: string;
  read: boolean;
  aiGenerated: boolean;
}

export const SmartNotifications: React.FC = () => {
  const { showSuccess, showInfo } = useToast();
  const { projects, tasks, risks } = useData();
  const [notifications, setNotifications] = useState<SmartNotification[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread' | 'ai' | 'critical'>('all');

  useEffect(() => {
    generateSmartNotifications();
    
    // Generate new notifications every 30 seconds
    const interval = setInterval(generateSmartNotifications, 30000);
    return () => clearInterval(interval);
  }, [projects, tasks, risks]);

  const generateSmartNotifications = () => {
    const newNotifications: SmartNotification[] = [];

    // AI-generated insights
    const overBudgetProjects = projects.filter(p => (p.spent / p.budget) > 0.9);
    if (overBudgetProjects.length > 0) {
      newNotifications.push({
        id: `budget_alert_${Date.now()}`,
        type: 'ai_insight',
        priority: 'high',
        title: 'IA: Risco de Estouro de Orçamento',
        message: `${overBudgetProjects.length} projeto(s) estão próximos do limite orçamentário. Recomenda-se revisão imediata.`,
        actionable: true,
        action: {
          label: 'Ver Projetos',
          handler: () => showInfo('Navegação', 'Redirecionando para gestão de projetos...')
        },
        metadata: { projectIds: overBudgetProjects.map(p => p.id) },
        timestamp: new Date().toISOString(),
        read: false,
        aiGenerated: true
      });
    }

    // Deadline alerts
    const upcomingDeadlines = tasks.filter(t => {
      const dueDate = new Date(t.dueDate);
      const now = new Date();
      const diffDays = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays <= 3 && diffDays > 0 && t.status !== 'completed';
    });

    if (upcomingDeadlines.length > 0) {
      newNotifications.push({
        id: `deadline_alert_${Date.now()}`,
        type: 'deadline_alert',
        priority: 'medium',
        title: 'Prazos Aproximando',
        message: `${upcomingDeadlines.length} tarefa(s) vencem nos próximos 3 dias`,
        actionable: true,
        action: {
          label: 'Ver Tarefas',
          handler: () => showInfo('Navegação', 'Redirecionando para gestão de tarefas...')
        },
        metadata: { taskIds: upcomingDeadlines.map(t => t.id) },
        timestamp: new Date().toISOString(),
        read: false,
        aiGenerated: false
      });
    }

    // Performance alerts
    const lowProgressProjects = projects.filter(p => p.progress < 30 && p.status === 'in_progress');
    if (lowProgressProjects.length > 0) {
      newNotifications.push({
        id: `performance_alert_${Date.now()}`,
        type: 'performance_alert',
        priority: 'medium',
        title: 'IA: Projetos com Baixo Progresso',
        message: `${lowProgressProjects.length} projeto(s) com progresso abaixo de 30%. Considere realocação de recursos.`,
        actionable: true,
        action: {
          label: 'Analisar',
          handler: () => showInfo('Análise', 'Abrindo análise de performance...')
        },
        metadata: { projectIds: lowProgressProjects.map(p => p.id) },
        timestamp: new Date().toISOString(),
        read: false,
        aiGenerated: true
      });
    }

    // Risk alerts
    const criticalRisks = risks.filter(r => r.level === 'critical' && r.status !== 'resolved');
    if (criticalRisks.length > 0) {
      newNotifications.push({
        id: `risk_alert_${Date.now()}`,
        type: 'risk_alert',
        priority: 'critical',
        title: 'Riscos Críticos Ativos',
        message: `${criticalRisks.length} risco(s) crítico(s) requerem atenção imediata`,
        actionable: true,
        action: {
          label: 'Ver Riscos',
          handler: () => showInfo('Navegação', 'Redirecionando para gestão de riscos...')
        },
        metadata: { riskIds: criticalRisks.map(r => r.id) },
        timestamp: new Date().toISOString(),
        read: false,
        aiGenerated: false
      });
    }

    // Opportunity alerts
    const completedProjects = projects.filter(p => p.status === 'completed');
    if (completedProjects.length > 0 && Math.random() > 0.7) {
      newNotifications.push({
        id: `opportunity_${Date.now()}`,
        type: 'opportunity',
        priority: 'low',
        title: 'IA: Oportunidade de Upsell',
        message: 'Clientes com projetos concluídos podem estar interessados em expansões',
        actionable: true,
        action: {
          label: 'Ver Oportunidades',
          handler: () => showInfo('Oportunidades', 'Analisando oportunidades de negócio...')
        },
        metadata: { projectIds: completedProjects.map(p => p.id) },
        timestamp: new Date().toISOString(),
        read: false,
        aiGenerated: true
      });
    }

    // Update notifications (keep only recent ones)
    setNotifications(prev => {
      const existing = prev.filter(n => 
        new Date(n.timestamp).getTime() > Date.now() - 24 * 60 * 60 * 1000
      );
      return [...newNotifications, ...existing].slice(0, 50);
    });
  };

  const getNotificationIcon = (type: SmartNotification['type']) => {
    switch (type) {
      case 'ai_insight':
        return <Brain size={20} className="text-purple-500" />;
      case 'deadline_alert':
        return <Clock size={20} className="text-orange-500" />;
      case 'performance_alert':
        return <TrendingUp size={20} className="text-blue-500" />;
      case 'risk_alert':
        return <AlertTriangle size={20} className="text-red-500" />;
      case 'opportunity':
        return <Target size={20} className="text-green-500" />;
      default:
        return <Bell size={20} className="text-gray-500" />;
    }
  };

  const getPriorityColor = (priority: SmartNotification['priority']) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  const markAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => 
      n.id === id ? { ...n, read: true } : n
    ));
  };

  const executeAction = (notification: SmartNotification) => {
    if (notification.action) {
      notification.action.handler();
      markAsRead(notification.id);
    }
  };

  const filteredNotifications = notifications.filter(notification => {
    switch (filter) {
      case 'unread':
        return !notification.read;
      case 'ai':
        return notification.aiGenerated;
      case 'critical':
        return notification.priority === 'critical' || notification.priority === 'high';
      default:
        return true;
    }
  });

  const unreadCount = notifications.filter(n => !n.read).length;
  const criticalCount = notifications.filter(n => n.priority === 'critical' && !n.read).length;

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl shadow-lg">
            <Brain className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Notificações Inteligentes
          </h3>
          {unreadCount > 0 && (
            <span className="bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold animate-pulse">
              {unreadCount} novas
            </span>
          )}
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="all">Todas</option>
            <option value="unread">Não Lidas</option>
            <option value="ai">IA Geradas</option>
            <option value="critical">Críticas</option>
          </select>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-200 dark:border-blue-700">
          <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{notifications.length}</div>
          <div className="text-sm text-blue-700 dark:text-blue-300">Total</div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-xl border border-red-200 dark:border-red-700">
          <div className="text-2xl font-bold text-red-900 dark:text-red-100">{unreadCount}</div>
          <div className="text-sm text-red-700 dark:text-red-300">Não Lidas</div>
        </div>
        <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-xl border border-purple-200 dark:border-purple-700">
          <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">
            {notifications.filter(n => n.aiGenerated).length}
          </div>
          <div className="text-sm text-purple-700 dark:text-purple-300">IA Geradas</div>
        </div>
        <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-xl border border-orange-200 dark:border-orange-700">
          <div className="text-2xl font-bold text-orange-900 dark:text-orange-100">{criticalCount}</div>
          <div className="text-sm text-orange-700 dark:text-orange-300">Críticas</div>
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-4 max-h-96 overflow-y-auto">
        {filteredNotifications.map((notification) => (
          <div
            key={notification.id}
            className={`p-4 rounded-xl border transition-all duration-300 hover:shadow-lg ${
              notification.read 
                ? 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600' 
                : 'bg-white dark:bg-gray-600 border-accent/30 shadow-lg'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-3 flex-1">
                {getNotificationIcon(notification.type)}
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <h4 className="font-semibold text-primary dark:text-white">{notification.title}</h4>
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium border ${getPriorityColor(notification.priority)}`}>
                      {notification.priority === 'critical' ? 'Crítico' :
                       notification.priority === 'high' ? 'Alto' :
                       notification.priority === 'medium' ? 'Médio' : 'Baixo'}
                    </span>
                    {notification.aiGenerated && (
                      <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs font-medium">
                        IA
                      </span>
                    )}
                  </div>
                  
                  <p className="text-gray-600 dark:text-gray-300 mb-3">{notification.message}</p>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">
                      {new Date(notification.timestamp).toLocaleString('pt-BR')}
                    </span>
                    
                    {notification.actionable && notification.action && (
                      <button
                        onClick={() => executeAction(notification)}
                        className="bg-accent text-white px-3 py-1 rounded-lg hover:bg-accent-dark transition-colors text-sm font-medium"
                      >
                        {notification.action.label}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {!notification.read && (
                <button
                  onClick={() => markAsRead(notification.id)}
                  className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
                  title="Marcar como lida"
                >
                  <CheckCircle size={16} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredNotifications.length === 0 && (
        <div className="text-center py-12">
          <Bell className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <p className="text-gray-600 dark:text-gray-300 text-lg">Nenhuma notificação encontrada</p>
          <p className="text-gray-500 dark:text-gray-400">Tente ajustar os filtros</p>
        </div>
      )}
    </div>
  );
};