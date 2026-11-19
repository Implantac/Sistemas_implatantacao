import React from 'react';
import { Zap } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  subtitle?: string;
  description?: string;
  icon?: React.ComponentType<any>;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export const EmptyState = ({ title, subtitle, description, icon: Icon, action }: EmptyStateProps) => (
  <div className="p-12 text-center">
    {Icon ? (
      <div className="mx-auto h-16 w-16 text-gray-400 mb-4 flex items-center justify-center">
        <Icon size={40} />
      </div>
    ) : (
      <div className="mx-auto h-16 w-16 text-gray-400 mb-4">⚡</div>
    )}
    <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
    <p className="text-gray-500 max-w-sm mx-auto">{description || subtitle}</p>
    {action && (
      <button
        onClick={action.onClick}
        className="mt-4 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent-dark transition-colors"
      >
        {action.label}
      </button>
    )}
  </div>
);


