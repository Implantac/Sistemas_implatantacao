import React from 'react';
import { CheckSquare, X, Download, Archive, Trash2, Edit, Share } from 'lucide-react';

interface BulkOperationsProps {
  selectedItems: string[];
  onClearSelection: () => void;
  onBulkAction: (action: string) => void;
}

export const BulkOperations: React.FC<BulkOperationsProps> = ({
  selectedItems,
  onClearSelection,
  onBulkAction
}) => {
  if (selectedItems.length === 0) return null;

  const actions = [
    { id: 'export', label: 'Exportar', icon: Download, color: 'blue' },
    { id: 'archive', label: 'Arquivar', icon: Archive, color: 'yellow' },
    { id: 'edit', label: 'Editar', icon: Edit, color: 'green' },
    { id: 'share', label: 'Compartilhar', icon: Share, color: 'purple' },
    { id: 'delete', label: 'Excluir', icon: Trash2, color: 'red' }
  ];

  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 p-6 z-40 animate-slideInFromBottom">
      <div className="flex items-center justify-between space-x-6">
        <div className="flex items-center space-x-3">
          <CheckSquare size={20} className="text-accent" />
          <span className="font-semibold text-primary dark:text-white">
            {selectedItems.length} itens selecionados
          </span>
        </div>

        <div className="flex items-center space-x-2">
          {actions.map((action) => (
            <button
              key={action.id}
              onClick={() => onBulkAction(action.id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all duration-200 hover:scale-105 ${
                action.color === 'blue' ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' :
                action.color === 'yellow' ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' :
                action.color === 'green' ? 'bg-green-100 text-green-700 hover:bg-green-200' :
                action.color === 'purple' ? 'bg-purple-100 text-purple-700 hover:bg-purple-200' :
                'bg-red-100 text-red-700 hover:bg-red-200'
              }`}
            >
              <action.icon size={16} />
              <span>{action.label}</span>
            </button>
          ))}

          <button
            onClick={onClearSelection}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg font-medium transition-all duration-200 hover:scale-105"
          >
            <X size={16} />
            <span>Limpar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
