import React from 'react';
import {
  CheckCircle,
  XCircle,
  AlertCircle,
  Clock,
  User,
  FileText,
  MessageSquare,
  Building2,
  FolderKanban,
  AlertTriangle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Activity {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info' | 'update' | 'comment' | 'create' | 'delete';
  category: 'user' | 'company' | 'project' | 'task' | 'risk' | 'system';
  title: string;
  description: string;
  user: {
    name: string;
    avatar?: string;
  };
  timestamp: Date;
  metadata?: {
    link?: string;
    details?: string;
  };
}

interface ActivityTimelineProps {
  activities: Activity[];
  maxHeight?: string;
}

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({
  activities,
  maxHeight = '600px'
}) => {
  const getActivityIcon = (type: Activity['type']) => {
    switch (type) {
      case 'success':
        return <CheckCircle size={20} className="text-green-500" />;
      case 'error':
        return <XCircle size={20} className="text-red-500" />;
      case 'warning':
        return <AlertCircle size={20} className="text-yellow-500" />;
      case 'comment':
        return <MessageSquare size={20} className="text-blue-500" />;
      case 'create':
        return <FileText size={20} className="text-purple-500" />;
      case 'delete':
        return <XCircle size={20} className="text-red-500" />;
      case 'update':
        return <Clock size={20} className="text-orange-500" />;
      default:
        return <Clock size={20} className="text-gray-500" />;
    }
  };

  const getCategoryIcon = (category: Activity['category']) => {
    switch (category) {
      case 'user':
        return <User size={16} className="text-blue-500" />;
      case 'company':
        return <Building2 size={16} className="text-green-500" />;
      case 'project':
        return <FolderKanban size={16} className="text-purple-500" />;
      case 'task':
        return <CheckCircle size={16} className="text-orange-500" />;
      case 'risk':
        return <AlertTriangle size={16} className="text-red-500" />;
      default:
        return <Clock size={16} className="text-gray-500" />;
    }
  };

  const getActivityColor = (type: Activity['type']) => {
    switch (type) {
      case 'success':
        return 'border-green-500 bg-green-50 dark:bg-green-900/20';
      case 'error':
        return 'border-red-500 bg-red-50 dark:bg-red-900/20';
      case 'warning':
        return 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20';
      case 'comment':
        return 'border-blue-500 bg-blue-50 dark:bg-blue-900/20';
      case 'create':
        return 'border-purple-500 bg-purple-50 dark:bg-purple-900/20';
      case 'delete':
        return 'border-red-500 bg-red-50 dark:bg-red-900/20';
      default:
        return 'border-gray-300 bg-gray-50 dark:bg-gray-800/50';
    }
  };

  const formatTimestamp = (date: Date) => {
    return formatDistanceToNow(date, {
      addSuffix: true,
      locale: ptBR
    });
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">
          Linha do Tempo
        </h3>
        <span className="text-sm text-gray-500 dark:text-gray-400">
          {activities.length} atividade(s)
        </span>
      </div>

      <div
        className="space-y-4 overflow-y-auto pr-2 custom-scrollbar"
        style={{ maxHeight }}
      >
        {activities.length === 0 ? (
          <div className="text-center py-12">
            <Clock className="mx-auto h-12 w-12 text-gray-300 dark:text-gray-600 mb-4" />
            <p className="text-gray-500 dark:text-gray-400">Nenhuma atividade recente</p>
          </div>
        ) : (
          activities.map((activity, index) => (
            <div key={activity.id} className="relative">
              {/* Timeline line */}
              {index < activities.length - 1 && (
                <div className="absolute left-5 top-12 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-700" />
              )}

              {/* Activity card */}
              <div className={`relative flex space-x-4 p-4 rounded-xl border-l-4 ${getActivityColor(activity.type)} transition-all duration-300 hover:shadow-md`}>
                {/* Icon */}
                <div className="flex-shrink-0 w-10 h-10 bg-white dark:bg-gray-800 rounded-full border-2 border-gray-200 dark:border-gray-700 flex items-center justify-center shadow-sm z-10">
                  {getActivityIcon(activity.type)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-semibold text-gray-900 dark:text-white">
                        {activity.title}
                      </h4>
                      {getCategoryIcon(activity.category)}
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap ml-2">
                      {formatTimestamp(activity.timestamp)}
                    </span>
                  </div>

                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                    {activity.description}
                  </p>

                  {/* User info */}
                  <div className="flex items-center space-x-2">
                    {activity.user.avatar ? (
                      <img
                        src={activity.user.avatar}
                        alt={activity.user.name}
                        className="w-6 h-6 rounded-full border border-gray-200 dark:border-gray-700"
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-accent to-accent-dark flex items-center justify-center">
                        <span className="text-white text-xs font-bold">
                          {activity.user.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {activity.user.name}
                    </span>
                  </div>

                  {/* Metadata */}
                  {activity.metadata?.details && (
                    <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-900/50 p-2 rounded-lg">
                      {activity.metadata.details}
                    </div>
                  )}

                  {/* Action link */}
                  {activity.metadata?.link && (
                    <button
                      onClick={() => window.location.href = activity.metadata!.link!}
                      className="mt-2 text-xs text-accent hover:text-accent-dark font-medium transition-colors"
                    >
                      Ver detalhes →
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #d1d5db;
          border-radius: 3px;
        }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #4b5563;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #9ca3af;
        }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #6b7280;
        }
      `}</style>
    </div>
  );
};
