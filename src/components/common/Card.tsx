import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  padding = 'md',
  hover = false,
  onClick
}) => {
  const getPaddingClasses = () => {
    switch (padding) {
      case 'none':
        return '';
      case 'sm':
        return 'p-4';
      case 'lg':
        return 'p-8';
      default:
        return 'p-6';
    }
  };

  return (
    <div
      className={`bg-white dark:bg-gray-800 backdrop-blur-sm rounded-2xl border-2 border-gray-200 dark:border-gray-700 shadow-lg dark:shadow-2xl ${getPaddingClasses()} ${
        hover ? 'card-hover hover:border-accent-500/50 dark:hover:border-accent-600 hover:shadow-xl dark:hover:shadow-accent-900/20' : ''
      } ${onClick ? 'cursor-pointer interactive' : ''} ${className} relative overflow-hidden group`}
      onClick={onClick}
    >
      {/* Subtle background pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-gray-100/40 dark:to-gray-700/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      {/* Content */}
      <div className="relative z-10">
      {children}
      </div>
    </div>
  );
};