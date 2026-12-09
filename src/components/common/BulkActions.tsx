import React from 'react';
import { Trash2, Archive, Download } from 'lucide-react';

interface BulkAction {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: string | number; className?: string }>;
  variant: 'primary' | 'secondary' | 'danger';
}

interface BulkActionsProps {
  selectedItems: string[];
  onAction: (actionId: string, itemIds: string[]) => void;
  onClearSelection: () => void;
  actions?: BulkAction[];
}

export const BulkActions: React.FC<BulkActionsProps> = ({
  selectedItems,
  onAction,
  onClearSelection,
  actions = [
    { id: 'export', label: 'Exportar', icon: Download, variant: 'secondary' },
    { id: 'archive', label: 'Arquivar', icon: Archive, variant: 'secondary' },
    { id: 'delete', label: 'Excluir', icon: Trash2, variant: 'danger' }
  ]
}) => {
  if (selectedItems.length === 0) return null;

  const getVariantClasses = (variant: BulkAction['variant']) => {
    switch (variant) {
      case 'primary':
        return 'bg-accent text-white hover:bg-accent-dark';
      case 'danger':
        return 'bg-red-500 text-white hover:bg-red-600';
      default:
        return 'bg-gray-500 text-white hover:bg-gray-600';
    }
  };

  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 p-6 z-40 animate-slideInFromBottom">
      <div className="flex items-center space-x-6">
        <div className="flex items-center space-x-3">
          <span className="font-semibold text-primary dark:text-white">
            {selectedItems.length} itens selecionados
          </span>
        </div>
        
        <div className="flex items-center space-x-3">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                onClick={() => onAction(action.id, selectedItems)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${getVariantClasses(action.variant)}`}
              >
                <Icon size={16} />
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
        
        <button
          onClick={onClearSelection}
          className="text-sm text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 font-medium"
        >
          Limpar Seleção
        </button>
      </div>
    </div>
  );
};
