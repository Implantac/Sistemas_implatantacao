import React from 'react';
import { CheckCircle, MessageCircle, AlertTriangle, FileText } from 'lucide-react';
import { useData } from '../../contexts/DataContext';

interface Activity {
  id: string;
  type: 'task_completed' | 'message_sent' | 'risk_identified' | 'report_generated';
  title: string;
  description: string;
  timestamp: string;
  user: string;
}

const mockActivities: Activity[] = [
  {
    id: '1',
    type: 'task_completed',
    title: 'Tarefa concluída',
    description: 'Configuração módulo RH finalizada',
    timestamp: '2024-03-10T14:30:00Z',
    user: 'Ana Costa'
  },
  {
    id: '2',
    type: 'message_sent',
    title: 'Nova mensagem',
    description: 'Atualização sobre migração de dados',
    timestamp: '2024-03-10T14:25:00Z',
    user: 'João Santos'
  },
  {
    id: '3',
    type: 'risk_identified',
    title: 'Risco identificado',
    description: 'Possível atraso na migração de dados',
    timestamp: '2024-03-10T13:45:00Z',
    user: 'Maria Silva'
  },
  {
    id: '4',
    type: 'report_generated',
    title: 'Relatório gerado',
    description: 'Relatório semanal de progresso',
    timestamp: '2024-03-10T10:00:00Z',
    user: 'Sistema'
  }
];

const getActivityIcon = (type: Activity['type']) => {
  switch (type) {
    case 'task_completed':
      return <CheckCircle size={16} className="text-green-500" />;
    case 'message_sent':
      return <MessageCircle size={16} className="text-blue-500" />;
    case 'risk_identified':
      return <AlertTriangle size={16} className="text-orange-500" />;
    case 'report_generated':
      return <FileText size={16} className="text-purple-500" />;
  }
};

const getActivityColor = (type: Activity['type']) => {
  switch (type) {
    case 'task_completed':
      return 'bg-green-50 border-green-200';
    case 'message_sent':
      return 'bg-blue-50 border-blue-200';
    case 'risk_identified':
      return 'bg-orange-50 border-orange-200';
    case 'report_generated':
      return 'bg-purple-50 border-purple-200';
  }
};

export const RecentActivity: React.FC = () => {
  const { auditLogs } = useData();
  
  // Combine mock activities with real audit logs
  const recentAuditActivities = auditLogs.slice(0, 3).map(log => ({
    id: log.id,
    type: log.action.includes('create') ? 'task_completed' as const :
          log.action.includes('message') ? 'message_sent' as const :
          log.action.includes('update') ? 'task_completed' as const : 'report_generated' as const,
    title: log.action.includes('create') ? 'Item criado' :
           log.action.includes('message') ? 'Mensagem enviada' :
           log.action.includes('update') ? 'Item atualizado' : 'Ação executada',
    description: `${log.action} em ${log.resource}`,
    timestamp: log.timestamp,
    user: log.userId === '1' ? 'Maria Silva' : 'Sistema'
  }));
  
  const allActivities = [...recentAuditActivities, ...mockActivities].slice(0, 6);

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInHours = Math.floor((now.getTime() - time.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Agora há pouco';
    if (diffInHours < 24) return `${diffInHours}h atrás`;
    return `${Math.floor(diffInHours / 24)}d atrás`;
  };

  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200">
      <h3 className="text-lg font-semibold text-primary mb-4">Atividade Recente</h3>
      
      <div className="space-y-4">
        {allActivities.map((activity) => (
          <div 
            key={activity.id} 
            className={`flex items-start space-x-3 p-3 rounded-lg border ${getActivityColor(activity.type)}`}
          >
            <div className="mt-0.5">
              {getActivityIcon(activity.type)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-primary">{activity.title}</p>
              <p className="text-sm text-gray-600 mt-1">{activity.description}</p>
              <div className="flex items-center space-x-2 mt-2 text-xs text-gray-500">
                <span>{activity.user}</span>
                <span>•</span>
                <span>{formatTimeAgo(activity.timestamp)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-200">
        <button className="text-sm text-accent hover:text-accent-dark font-medium">
          Ver todas as atividades
        </button>
      </div>
    </div>
  );
};