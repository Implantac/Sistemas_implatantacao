import React, { useState, useEffect } from 'react';
import {
  Clock,
  User,
  FileText,
  CheckCircle,
  AlertCircle,
  Trash2,
  Edit,
  Plus,
  MessageCircle,
  Upload,
  Download,
  UserPlus,
  Settings,
  TrendingUp,
  Filter
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Activity {
  id: string;
  type: 'create' | 'update' | 'delete' | 'comment' | 'upload' | 'download' | 'assign' | 'complete' | 'status_change';
  user: {
    name: string;
    avatar?: string;
  };
  target: string;
  targetType: 'project' | 'task' | 'company' | 'user' | 'document' | 'risk';
  description: string;
  metadata?: Record<string, any>;
  timestamp: Date;
  priority?: 'low' | 'medium' | 'high';
}

interface ActivityTimelineProps {
  activities: Activity[];
  maxItems?: number;
  showFilters?: boolean;
  realTime?: boolean;
}

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({
  activities: initialActivities,
  maxItems = 20,
  showFilters = true,
  realTime = false
}) => {
  const [activities, setActivities] = useState<Activity[]>(initialActivities);
  const [filter, setFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<Activity['type'] | 'all'>('all');
  const [visibleCount, setVisibleCount] = useState(maxItems);

  useEffect(() => {
    if (realTime) {
      const interval = setInterval(() => {
        // Simulate real-time updates
        const shouldUpdate = Math.random() > 0.7;
        if (shouldUpdate && activities.length > 0) {
          const randomActivity = {
            ...activities[Math.floor(Math.random() * activities.length)],
            id: Date.now().toString(),
            timestamp: new Date()
          };
          setActivities(prev => [randomActivity, ...prev]);
        }
      }, 10000);

      return () => clearInterval(interval);
    }
  }, [realTime, activities]);

  const getIcon = (type: Activity['type']) => {
    const iconClass = "text-white";
    switch (type) {
      case 'create':
        return <Plus size={16} className={iconClass} />;
      case 'update':
        return <Edit size={16} className={iconClass} />;
      case 'delete':
        return <Trash2 size={16} className={iconClass} />;
      case 'comment':
        return <MessageCircle size={16} className={iconClass} />;
      case 'upload':
        return <Upload size={16} className={iconClass} />;
      case 'download':
        return <Download size={16} className={iconClass} />;
      case 'assign':
        return <UserPlus size={16} className={iconClass} />;
      case 'complete':
        return <CheckCircle size={16} className={iconClass} />;
      case 'status_change':
        return <TrendingUp size={16} className={iconClass} />;
      default:
        return <FileText size={16} className={iconClass} />;
    }
  };

  const getIconBackground = (type: Activity['type']) => {
    switch (type) {
      case 'create':
        return 'bg-gradient-to-br from-green-500 to-green-600';
      case 'update':
        return 'bg-gradient-to-br from-blue-500 to-blue-600';
      case 'delete':
        return 'bg-gradient-to-br from-red-500 to-red-600';
      case 'comment':
        return 'bg-gradient-to-br from-purple-500 to-purple-600';
      case 'upload':
        return 'bg-gradient-to-br from-indigo-500 to-indigo-600';
      case 'download':
        return 'bg-gradient-to-br from-cyan-500 to-cyan-600';
      case 'assign':
        return 'bg-gradient-to-br from-orange-500 to-orange-600';
      case 'complete':
        return 'bg-gradient-to-br from-emerald-500 to-emerald-600';
      case 'status_change':
        return 'bg-gradient-to-br from-yellow-500 to-yellow-600';
      default:
        return 'bg-gradient-to-br from-gray-500 to-gray-600';
    }
  };

  const getTypeLabel = (type: Activity['type']) => {
    const labels: Record<Activity['type'], string> = {
      create: 'Criação',
      update: 'Atualização',
      delete: 'Exclusão',
      comment: 'Comentário',
      upload: 'Upload',
      download: 'Download',
      assign: 'Atribuição',
      complete: 'Conclusão',
      status_change: 'Mudança de Status'
    };
    return labels[type];
  };

  const filteredActivities = activities
    .filter(activity => {
      if (typeFilter !== 'all' && activity.type !== typeFilter) return false;
      if (filter === 'all') return true;
      return activity.targetType === filter;
    })
    .slice(0, visibleCount);

  const activityTypes: Activity['type'][] = [
    'create', 'update', 'delete', 'comment', 'upload',
    'download', 'assign', 'complete', 'status_change'
  ];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-gradient-to-br from-accent to-accent-dark rounded-lg">
            <Clock className="text-white" size={24} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              Timeline de Atividades
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {filteredActivities.length} atividades
              {realTime && (
                <span className="ml-2 inline-flex items-center">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </span>
                  <span className="ml-1 text-xs text-green-600 dark:text-green-400">
                    Ao vivo
                  </span>
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {showFilters && (
        <div className="mb-6 space-y-3">
          <div className="flex items-center space-x-2 overflow-x-auto pb-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-sm rounded-lg whitespace-nowrap transition-colors ${
                filter === 'all'
                  ? 'bg-accent text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
              }`}
            >
              Todos
            </button>
            {['project', 'task', 'company', 'user', 'document', 'risk'].map(type => (
              <button
                key={type}
                onClick={() => setFilter(type)}
                className={`px-3 py-1.5 text-sm rounded-lg whitespace-nowrap transition-colors ${
                  filter === type
                    ? 'bg-accent text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                }`}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}s
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-2 overflow-x-auto pb-2">
            <Filter size={16} className="text-gray-400 flex-shrink-0" />
            <button
              onClick={() => setTypeFilter('all')}
              className={`px-2 py-1 text-xs rounded whitespace-nowrap transition-colors ${
                typeFilter === 'all'
                  ? 'bg-accent text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
              }`}
            >
              Todas ações
            </button>
            {activityTypes.map(type => (
              <button
                key={type}
                onClick={() => setTypeFilter(type)}
                className={`px-2 py-1 text-xs rounded whitespace-nowrap transition-colors ${
                  typeFilter === type
                    ? 'bg-accent text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                }`}
              >
                {getTypeLabel(type)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="relative">
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-accent via-accent/50 to-transparent" />

        <div className="space-y-4">
          {filteredActivities.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400">
                Nenhuma atividade encontrada
              </p>
            </div>
          ) : (
            filteredActivities.map((activity, index) => (
              <div
                key={activity.id}
                className="relative flex items-start space-x-4 group animate-fadeIn"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className={`flex-shrink-0 w-12 h-12 rounded-xl ${getIconBackground(
                  activity.type
                )} flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform z-10`}>
                  {getIcon(activity.type)}
                </div>

                <div className="flex-1 bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      {activity.user.avatar ? (
                        <img
                          src={activity.user.avatar}
                          alt={activity.user.name}
                          className="w-6 h-6 rounded-full"
                        />
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-accent to-accent-dark flex items-center justify-center">
                          <span className="text-xs text-white font-bold">
                            {activity.user.name.charAt(0)}
                          </span>
                        </div>
                      )}
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        {activity.user.name}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {getTypeLabel(activity.type).toLowerCase()}
                      </span>
                    </div>

                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDistanceToNow(activity.timestamp, {
                        addSuffix: true,
                        locale: ptBR
                      })}
                    </span>
                  </div>

                  <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                    {activity.description}
                  </p>

                  <div className="flex items-center space-x-2">
                    <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-600">
                      {activity.targetType}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {activity.target}
                    </span>

                    {activity.priority && (
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                          activity.priority === 'high'
                            ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                            : activity.priority === 'medium'
                            ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'
                            : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                        }`}
                      >
                        {activity.priority}
                      </span>
                    )}
                  </div>

                  {activity.metadata && Object.keys(activity.metadata).length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {Object.entries(activity.metadata).map(([key, value]) => (
                          <div key={key}>
                            <span className="text-gray-500 dark:text-gray-400">
                              {key}:
                            </span>{' '}
                            <span className="font-medium text-gray-700 dark:text-gray-300">
                              {String(value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {filteredActivities.length < activities.length && (
          <div className="mt-6 text-center">
            <button
              onClick={() => setVisibleCount(prev => prev + 10)}
              className="px-6 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors font-medium"
            >
              Carregar mais atividades
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out forwards;
          opacity: 0;
        }
      `}</style>
    </div>
  );
};
