import React from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ComponentType<{ size?: string | number; className?: string }>;
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  children,
  className = '',
  disabled,
  ...props
}) => {
  const getVariantClasses = () => {
    switch (variant) {
      case 'secondary':
      case 'outline':
        return 'bg-white text-gray-800 border-2 border-gray-300 hover:bg-gray-50 hover:border-gray-400 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 dark:hover:bg-gray-600 dark:hover:border-gray-500 shadow-md hover:shadow-lg dark:shadow-xl';
      case 'danger':
        return 'bg-gradient-to-r from-danger to-danger-dark text-white hover:from-danger-dark hover:to-danger dark:from-danger-dark dark:to-danger dark:hover:from-danger dark:hover:to-danger-light shadow-md hover:shadow-lg dark:shadow-xl';
      case 'success':
        return 'bg-gradient-to-r from-success to-success-dark text-white hover:from-success-dark hover:to-success dark:from-success-dark dark:to-success dark:hover:from-success dark:hover:to-success-light shadow-md hover:shadow-lg dark:shadow-xl';
      case 'warning':
        return 'bg-gradient-to-r from-warning to-warning-dark text-white hover:from-warning-dark hover:to-warning dark:from-warning-dark dark:to-warning dark:hover:from-warning dark:hover:to-warning-light shadow-md hover:shadow-lg dark:shadow-xl';
      case 'ghost':
        return 'text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-200 dark:hover:bg-gray-700 dark:hover:text-gray-100 hover:shadow-md dark:hover:shadow-lg';
      default:
        return 'bg-gradient-to-r from-accent-600 to-accent-700 text-white hover:from-accent-700 hover:to-accent-800 dark:from-accent-500 dark:to-accent-600 dark:hover:from-accent-400 dark:hover:to-accent-500 shadow-md hover:shadow-xl dark:shadow-xl';
    }
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'px-4 py-2 text-sm';
      case 'lg':
        return 'px-8 py-4 text-lg';
      default:
        return 'px-6 py-3 text-base';
    }
  };

  return (
    <button
      className={`
        inline-flex items-center justify-center space-x-2 font-semibold rounded-2xl
        transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-accent-100 dark:focus:ring-accent-900 focus:ring-offset-2 dark:focus:ring-offset-gray-800
        disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transform hover:scale-105 active:scale-95
        ${getVariantClasses()}
        ${getSizeClasses()}
        ${className}
      `}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <Loader2 size={18} className="animate-spin" />
      ) : (
        Icon && <Icon size={18} />
      )}
      <span>{children}</span>
    </button>
  );
};
