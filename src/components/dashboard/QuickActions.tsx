import React, { useState } from 'react';
import { Plus, Users, Folder, CheckSquare, MessageCircle, FileText } from 'lucide-react';

interface QuickActionsProps {
  onAction: (action: string) => void;
}

export const QuickActions: React.FC<QuickActionsProps> = ({ onAction }) => {
  const [isLoading, setIsLoading] = useState<string | null>(null);

  const handleAction = async (actionId: string) => {
    setIsLoading(actionId);
    onAction(actionId);
    
    // Simulate action processing
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsLoading(null);
  };

  const actions = [
    {
      id: 'new-project',
      label: 'Novo Projeto',
      icon: Folder,
      color: 'bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700',
      description: 'Criar um novo projeto'
    },
    {
      id: 'new-task',
      label: 'Nova Tarefa',
      icon: CheckSquare,
      color: 'bg-gradient-to-br from-green-500 to-green-600 hover:from-green-600 hover:to-green-700',
      description: 'Adicionar nova tarefa'
    },
    {
      id: 'new-user',
      label: 'Novo Usuário',
      icon: Users,
      color: 'bg-gradient-to-br from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700',
      description: 'Cadastrar usuário'
    },
    {
      id: 'new-company',
      label: 'Nova Empresa',
      icon: Plus,
      color: 'bg-gradient-to-br from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700',
      description: 'Adicionar empresa'
    },
    {
      id: 'send-message',
      label: 'Enviar Mensagem',
      icon: MessageCircle,
      color: 'bg-gradient-to-br from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700',
      description: 'Comunicação rápida'
    },
    {
      id: 'generate-report',
      label: 'Gerar Relatório',
      icon: FileText,
      color: 'bg-gradient-to-br from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700',
      description: 'Relatório personalizado'
    }
  ];

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm p-8 rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft">
      <h3 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-6">Ações Rápidas</h3>
      
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              onClick={() => handleAction(action.id)}
              disabled={isLoading === action.id}
              className={`${action.color} text-white p-6 rounded-2xl transition-all duration-300 hover:scale-110 hover:shadow-2xl group relative overflow-hidden shadow-lg`}
              title={action.description}
            >
              {/* Background effect */}
              <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              
              <div className="flex flex-col items-center space-y-3 relative z-10">
                {isLoading === action.id ? (
                  <div className="w-7 h-7 border-3 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Icon size={28} className="group-hover:scale-125 transition-transform duration-300 drop-shadow-lg" />
                )}
                <span className="text-sm font-bold text-center leading-tight">
                  {isLoading === action.id ? 'Processando...' : action.label}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};