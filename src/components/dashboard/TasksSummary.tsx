import React from 'react';
import { Clock, CheckCircle, AlertCircle, Circle } from 'lucide-react';
import { Task } from '../../types';

interface TasksSummaryProps {
  tasks: Task[];
}

const getStatusIcon = (status: Task['status']) => {
  switch (status) {
    case 'completed':
      return <CheckCircle size={16} className="text-green-500" />;
    case 'in_progress':
      return <Clock size={16} className="text-blue-500" />;
    case 'blocked':
      return <AlertCircle size={16} className="text-red-500" />;
    default:
      return <Circle size={16} className="text-gray-400" />;
  }
};

const getPriorityColor = (priority: Task['priority']) => {
  switch (priority) {
    case 'critical':
      return 'bg-red-100 text-red-800';
    case 'high':
      return 'bg-orange-100 text-orange-800';
    case 'medium':
      return 'bg-yellow-100 text-yellow-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const getPriorityLabel = (priority: Task['priority']) => {
  switch (priority) {
    case 'critical':
      return 'Crítica';
    case 'high':
      return 'Alta';
    case 'medium':
      return 'Média';
    default:
      return 'Baixa';
  }
};

export const TasksSummary: React.FC<TasksSummaryProps> = ({ tasks }) => {
  const taskStats = {
    total: tasks.length,
    completed: tasks.filter(t => t.status === 'completed').length,
    inProgress: tasks.filter(t => t.status === 'in_progress').length,
    pending: tasks.filter(t => t.status === 'pending').length,
    blocked: tasks.filter(t => t.status === 'blocked').length,
  };

  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200">
      <h3 className="text-lg font-semibold text-primary mb-4">Resumo de Tarefas</h3>
      
      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="text-center p-3 bg-green-50 rounded-lg">
          <div className="text-2xl font-bold text-success">{taskStats.completed}</div>
          <div className="text-sm text-green-700">Concluídas</div>
        </div>
        <div className="text-center p-3 bg-blue-50 rounded-lg">
          <div className="text-2xl font-bold text-info">{taskStats.inProgress}</div>
          <div className="text-sm text-blue-700">Em Andamento</div>
        </div>
        <div className="text-center p-3 bg-gray-50 rounded-lg">
          <div className="text-2xl font-bold text-gray-600">{taskStats.pending}</div>
          <div className="text-sm text-gray-700">Pendentes</div>
        </div>
        <div className="text-center p-3 bg-red-50 rounded-lg">
          <div className="text-2xl font-bold text-danger">{taskStats.blocked}</div>
          <div className="text-sm text-red-700">Bloqueadas</div>
        </div>
      </div>

      {/* Recent Tasks */}
      <div className="space-y-3">
        <h4 className="font-medium text-primary">Tarefas Recentes</h4>
        {tasks.slice(0, 3).map((task) => (
          <div key={task.id} className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg">
            {getStatusIcon(task.status)}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-primary truncate">{task.title}</p>
              <div className="flex items-center space-x-2 mt-1">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(task.priority)}`}>
                  {getPriorityLabel(task.priority)}
                </span>
                <span className="text-xs text-gray-500">
                  {new Date(task.dueDate).toLocaleDateString('pt-BR')}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-medium text-primary">{task.progress}%</div>
              <div className="w-16 bg-gray-200 rounded-full h-1.5 mt-1">
                <div
                  className="bg-accent h-1.5 rounded-full"
                  style={{ width: `${task.progress}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};