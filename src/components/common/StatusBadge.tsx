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
        ? 'border-2 border-success text-success-dark bg-success-50 dark:border-green-600 dark:text-green-400 dark:bg-green-900/20'
        : 'bg-success-100 text-success-dark border-success/30 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800';
    }

    if (statusLower.includes('progress') || statusLower.includes('andamento') || statusLower.includes('review')) {
      return variant === 'outline'
        ? 'border-2 border-info text-info-dark bg-info-50 dark:border-blue-600 dark:text-blue-400 dark:bg-blue-900/20'
        : 'bg-info-100 text-info-dark border-info/30 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800';
    }

    if (statusLower.includes('pending') || statusLower.includes('pendente') || statusLower.includes('planning')) {
      return variant === 'outline'
        ? 'border-2 border-warning text-warning-dark bg-warning-50 dark:border-yellow-600 dark:text-yellow-400 dark:bg-yellow-900/20'
        : 'bg-warning-100 text-warning-dark border-warning/30 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800';
    }

    if (statusLower.includes('blocked') || statusLower.includes('error') || statusLower.includes('cancelled')) {
      return variant === 'outline'
        ? 'border-2 border-danger text-danger-dark bg-danger-50 dark:border-red-600 dark:text-red-400 dark:bg-red-900/20'
        : 'bg-danger-100 text-danger-dark border-danger/30 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800';
    }

    return variant === 'outline'
      ? 'border-2 border-gray-400 text-gray-800 bg-gray-50 dark:border-gray-600 dark:text-gray-400 dark:bg-gray-900/20'
      : 'bg-gray-200 text-gray-800 border-gray-400 dark:bg-gray-900/20 dark:text-gray-400 dark:border-gray-800';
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