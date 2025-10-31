import React from 'react';

interface ProgressBarProps {
  value: number;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'success' | 'warning' | 'danger';
  showLabel?: boolean;
  label?: string;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  size = 'md',
  color = 'primary',
  showLabel = true,
  label,
  className = ''
}) => {
  const percentage = Math.min((value / max) * 100, 100);

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'h-1';
      case 'lg':
        return 'h-4';
      default:
        return 'h-2';
    }
  };

  const getColorClasses = () => {
    switch (color) {
      case 'success':
        return 'bg-green-500';
      case 'warning':
        return 'bg-yellow-500';
      case 'danger':
        return 'bg-red-500';
      default:
        return 'bg-accent';
    }
  };

  const getBackgroundColor = () => {
    if (percentage >= 90) return 'bg-green-500';
    if (percentage >= 70) return 'bg-blue-500';
    if (percentage >= 50) return 'bg-yellow-500';
    if (percentage >= 30) return 'bg-orange-500';
    return 'bg-red-500';
  };

  return (
    <div className={className}>
      {showLabel && (
        <div className="flex justify-between text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
          <span className="flex items-center space-x-2">
            <span>{label || 'Progresso'}</span>
          </span>
          <span className="text-accent font-bold">{Math.round(percentage)}%</span>
        </div>
      )}
      <div className={`w-full progress-bar dark:bg-gray-700 rounded-full ${getSizeClasses()} shadow-inner`}>
        <div
          className={`progress-fill ${getSizeClasses()} rounded-full transition-all duration-500 ease-out shadow-lg`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};