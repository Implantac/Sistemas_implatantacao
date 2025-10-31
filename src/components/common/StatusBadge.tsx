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
        ? 'border-green-300 text-green-700 bg-green-50 dark:border-green-600 dark:text-green-400 dark:bg-green-900/20'
        : 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800';
    }
    
    if (statusLower.includes('progress') || statusLower.includes('andamento') || statusLower.includes('review')) {
      return variant === 'outline'
        ? 'border-blue-300 text-blue-700 bg-blue-50 dark:border-blue-600 dark:text-blue-400 dark:bg-blue-900/20'
        : 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800';
    }
    
    if (statusLower.includes('pending') || statusLower.includes('pendente') || statusLower.includes('planning')) {
      return variant === 'outline'
        ? 'border-yellow-300 text-yellow-700 bg-yellow-50 dark:border-yellow-600 dark:text-yellow-400 dark:bg-yellow-900/20'
        : 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800';
    }
    
    if (statusLower.includes('blocked') || statusLower.includes('error') || statusLower.includes('cancelled')) {
      return variant === 'outline'
        ? 'border-red-300 text-red-700 bg-red-50 dark:border-red-600 dark:text-red-400 dark:bg-red-900/20'
        : 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800';
    }
    
    return variant === 'outline'
      ? 'border-gray-300 text-gray-700 bg-gray-50 dark:border-gray-600 dark:text-gray-400 dark:bg-gray-900/20'
      : 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/20 dark:text-gray-400 dark:border-gray-800';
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
    <span className={`inline-flex items-center font-bold rounded-full border-2 shadow-lg ${getSizeClasses()} ${getStatusColor(status)} status-indicator transition-all duration-300 hover:scale-105`}>
      {status}
    </span>
  );
};