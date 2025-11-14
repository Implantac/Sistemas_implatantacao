import React from 'react';

interface StatusBadgeProps {
  status: string;
  variant?: 'default' | 'outline';
  size?: 'sm' | 'md' | 'lg';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ 
  status, 
  variant = 'default',
  size = 'md' 
}) => {
  const getStatusColor = (status: string) => {
    const statusLower = status.toLowerCase();

    if (statusLower.includes('ativo') || statusLower.includes('completed') || statusLower.includes('concluído')) {
      return variant === 'outline'
        ? 'border-2 border-success text-success-dark bg-success-50 dark:border-success-light dark:text-success-light dark:bg-success-dark/30'
        : 'bg-success-100 text-success-dark border-success/30 dark:bg-success-dark/40 dark:text-success-light dark:border-success-light/40';
    }

    if (statusLower.includes('progress') || statusLower.includes('andamento') || statusLower.includes('review')) {
      return variant === 'outline'
        ? 'border-2 border-info text-info-dark bg-info-50 dark:border-info-light dark:text-info-light dark:bg-info-dark/30'
        : 'bg-info-100 text-info-dark border-info/30 dark:bg-info-dark/40 dark:text-info-light dark:border-info-light/40';
    }

    if (statusLower.includes('pending') || statusLower.includes('pendente') || statusLower.includes('planning')) {
      return variant === 'outline'
        ? 'border-2 border-warning text-warning-dark bg-warning-50 dark:border-warning-light dark:text-warning-light dark:bg-warning-dark/30'
        : 'bg-warning-100 text-warning-dark border-warning/30 dark:bg-warning-dark/40 dark:text-warning-light dark:border-warning-light/40';
    }

    if (statusLower.includes('blocked') || statusLower.includes('error') || statusLower.includes('cancelled')) {
      return variant === 'outline'
        ? 'border-2 border-danger text-danger-dark bg-danger-50 dark:border-danger-light dark:text-danger-light dark:bg-danger-dark/30'
        : 'bg-danger-100 text-danger-dark border-danger/30 dark:bg-danger-dark/40 dark:text-danger-light dark:border-danger-light/40';
    }

    return variant === 'outline'
      ? 'border-2 border-gray-400 text-gray-800 bg-gray-50 dark:border-gray-500 dark:text-gray-200 dark:bg-gray-700/30'
      : 'bg-gray-200 text-gray-800 border-gray-400 dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600';
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'px-3 py-1.5 text-xs';
      case 'lg':
        return 'px-5 py-2.5 text-sm';
      default:
        return 'px-4 py-2 text-xs';
    }
  };

  return (
    <span className={`inline-flex items-center font-semibold rounded-full border ${getSizeClasses()} ${getStatusColor(status)} status-indicator transition-all duration-200 hover:scale-105 shadow-sm`}>
      {status}
    </span>
  );
};