import React, { useState } from 'react';
import { History, User, Filter, Calendar, Edit, Trash, Plus, MessageSquare, Paperclip } from 'lucide-react';
import { VisitHistory as VisitHistoryType } from '../../types';
import { formatDistanceToNow, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface VisitHistoryProps {
  visitId: string;
  history: VisitHistoryType[];
  loading?: boolean;
}

export default function VisitHistory({ visitId, history, loading = false }: VisitHistoryProps) {
  const [filterAction, setFilterAction] = useState<string>('all');

  // Obter ações únicas para o filtro
  const uniqueActions = Array.from(new Set(history.map(h => h.action)));

  // Filtrar histórico
  const filteredHistory = filterAction === 'all' 
    ? history 
    : history.filter(h => h.action === filterAction);

  // Função para obter ícone baseado na ação
  const getActionIcon = (action: string) => {
    switch (action) {
      case 'created':
        return <Plus className="w-4 h-4" />;
      case 'updated':
      case 'status_changed':
        return <Edit className="w-4 h-4" />;
      case 'deleted':
        return <Trash className="w-4 h-4" />;
      case 'comment_added':
        return <MessageSquare className="w-4 h-4" />;
      case 'attachment_added':
      case 'attachment_deleted':
        return <Paperclip className="w-4 h-4" />;
      default:
        return <History className="w-4 h-4" />;
    }
  };

  // Função para obter cor baseada na ação
  const getActionColor = (action: string) => {
    switch (action) {
      case 'created':
        return 'bg-green-100 text-green-700 border-green-300';
      case 'updated':
      case 'status_changed':
        return 'bg-blue-100 text-blue-700 border-blue-300';
      case 'deleted':
      case 'attachment_deleted':
        return 'bg-red-100 text-red-700 border-red-300';
      case 'comment_added':
        return 'bg-purple-100 text-purple-700 border-purple-300';
      case 'attachment_added':
        return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  // Função para formatar nome da ação
  const formatActionName = (action: string) => {
    const actionNames: { [key: string]: string } = {
      'created': 'Criado',
      'updated': 'Atualizado',
      'status_changed': 'Status Alterado',
      'deleted': 'Excluído',
      'comment_added': 'Comentário Adicionado',
      'attachment_added': 'Anexo Adicionado',
      'attachment_deleted': 'Anexo Removido'
    };
    return actionNames[action] || action;
  };

  // Função para renderizar mudança de valor
  const renderValueChange = (entry: VisitHistoryType) => {
    if (!entry.fieldName || (!entry.oldValue && !entry.newValue)) {
      return null;
    }

    return (
      <div className="mt-2 p-3 bg-gray-50 rounded-lg text-sm">
        <p className="font-medium text-gray-700 mb-2">Campo: {entry.fieldName}</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-gray-500 mb-1">Valor Anterior:</p>
            <p className="text-gray-700 font-mono text-xs bg-white p-2 rounded border">
              {entry.oldValue || <span className="text-gray-400 italic">vazio</span>}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Novo Valor:</p>
            <p className="text-gray-700 font-mono text-xs bg-white p-2 rounded border">
              {entry.newValue || <span className="text-gray-400 italic">vazio</span>}
            </p>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header com filtros */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <History className="w-5 h-5" />
          Histórico de Alterações
        </h3>

        {/* Filtro de ações */}
        {uniqueActions.length > 1 && (
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="px-3 py-1.5 border-2 border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">Todas as ações</option>
              {uniqueActions.map((action) => (
                <option key={action} value={action}>
                  {formatActionName(action)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Timeline */}
      {filteredHistory.length > 0 ? (
        <div className="relative">
          {/* Linha vertical */}
          <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200"></div>

          {/* Entradas do histórico */}
          <div className="space-y-6">
            {filteredHistory.map((entry, index) => (
              <div key={entry.id} className="relative pl-14">
                {/* Ícone na timeline */}
                <div className={`absolute left-0 w-12 h-12 rounded-full border-4 border-white flex items-center justify-center ${getActionColor(entry.action)}`}>
                  {getActionIcon(entry.action)}
                </div>

                {/* Card de conteúdo */}
                <div className="bg-white rounded-xl border-2 border-gray-200 p-4 hover:border-gray-300 transition-colors">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getActionColor(entry.action)}`}>
                          {formatActionName(entry.action)}
                        </span>
                        {entry.user && (
                          <span className="text-sm text-gray-600">
                            por <span className="font-medium">{entry.user.name}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-gray-700">{entry.description}</p>
                    </div>

                    {/* Timestamp */}
                    <div className="text-right ml-4">
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {format(new Date(entry.createdAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true, locale: ptBR })}
                      </p>
                    </div>
                  </div>

                  {/* Mudança de valores */}
                  {renderValueChange(entry)}

                  {/* Metadados adicionais */}
                  {(entry.ipAddress || entry.userAgent) && (
                    <details className="mt-3">
                      <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-700">
                        Detalhes técnicos
                      </summary>
                      <div className="mt-2 p-2 bg-gray-50 rounded text-xs text-gray-600 space-y-1">
                        {entry.ipAddress && <p>IP: {entry.ipAddress}</p>}
                        {entry.userAgent && <p className="truncate">User Agent: {entry.userAgent}</p>}
                      </div>
                    </details>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
          <History className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600 font-medium">
            {filterAction === 'all' ? 'Nenhum histórico disponível' : 'Nenhuma entrada encontrada para este filtro'}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            As alterações feitas nesta visita aparecerão aqui
          </p>
        </div>
      )}

      {/* Contador */}
      {filteredHistory.length > 0 && (
        <div className="text-center text-sm text-gray-500 pt-4 border-t">
          Mostrando {filteredHistory.length} de {history.length} {history.length === 1 ? 'entrada' : 'entradas'}
        </div>
      )}
    </div>
  );
}
