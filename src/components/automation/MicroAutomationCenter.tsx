import React, { useState } from 'react';
import { useMicroAutomationLogs, useCheckInactiveClients } from '../../hooks/useMicroAutomations';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { EmptyState } from '../common/EmptyState';
import { AlertTriangle, CheckCircle, SkipForward, Clock, RefreshCw, Zap } from 'lucide-react';

const statusIcons = {
  success: <CheckCircle className="w-4 h-4 text-emerald-500" />,
  skipped: <SkipForward className="w-4 h-4 text-amber-500" />,
  failed: <AlertTriangle className="w-4 h-4 text-red-500" />,
};

const automationLabels: Record<string, string> = {
  'task_chain': 'Cadeia de Tarefas',
  'sla_pause': 'Pausa de SLA',
  'client_followup': 'Follow-up Cliente',
};

export const MicroAutomationCenter: React.FC = () => {
  const [threshold, setThreshold] = useState(14);
  const { data: logs, isLoading, error } = useMicroAutomationLogs(50);
  const checkMutation = useCheckInactiveClients();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Zap className="w-6 h-6 text-amber-500" />
            Micro Automações
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Automações inteligentes para aceleração do fluxo de implantação
          </p>
        </div>
      </div>

      {/* Automation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <CheckCircle className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Cadeia de Tarefas</h3>
              <p className="text-sm text-gray-500 mt-1">
                Ao concluir uma tarefa, a próxima dependente é automaticamente ativada.
              </p>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800 mt-2">
                Ativo
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-50 rounded-lg">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Pausa de SLA</h3>
              <p className="text-sm text-gray-500 mt-1">
                Quando uma tarefa é bloqueada, o SLA é pausado e alertas são enviados.
              </p>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800 mt-2">
                Ativo
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-purple-50 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Follow-up Cliente</h3>
              <p className="text-sm text-gray-500 mt-1">
                Detecta clientes inativos e cria tarefas de reengajamento automaticamente.
              </p>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 mt-2">
                Manual / Agendado
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Manual Trigger */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900">Verificação de Clientes Inativos</h3>
            <p className="text-sm text-gray-500">
              Escaneia projetos sem atividade recente e cria follow-ups.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-sm text-gray-600">
              Inatividade (dias):
              <input
                type="number"
                min={1}
                max={90}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="ml-2 w-16 px-2 py-1 border border-gray-300 rounded text-sm"
              />
            </label>
            <Button
              onClick={() => checkMutation.mutate(threshold)}
              disabled={checkMutation.isPending}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${checkMutation.isPending ? 'animate-spin' : ''}`} />
              {checkMutation.isPending ? 'Verificando...' : 'Verificar Agora'}
            </Button>
          </div>
        </div>
        {checkMutation.isSuccess && (
          <div className="mt-3 p-3 bg-emerald-50 text-emerald-800 rounded-lg text-sm">
            Verificação concluída: {checkMutation.data.checked} projetos analisados,{' '}
            {checkMutation.data.followUpsCreated} follow-ups criados.
          </div>
        )}
        {checkMutation.isError && (
          <div className="mt-3 p-3 bg-red-50 text-red-800 rounded-lg text-sm">
            Erro: {checkMutation.error.message}
          </div>
        )}
      </Card>

      {/* Logs Table */}
      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Histórico de Automações</h3>
        {isLoading && (
          <div className="p-8 flex justify-center">
            <LoadingSpinner />
          </div>
        )}
        {error && (
          <div className="p-4 text-red-600 bg-red-50 rounded-lg text-sm">
            Erro ao carregar logs: {error.message}
          </div>
        )}
        {!isLoading && !error && (!logs || logs.length === 0) && (
          <EmptyState title="Nenhuma automação" description="Nenhuma automação executada recentemente." />
        )}
        {!isLoading && logs && logs.length > 0 && (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
                <tr>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-left">Automação</th>
                  <th className="px-3 py-2 text-left">Evento</th>
                  <th className="px-3 py-2 text-left">Ação</th>
                  <th className="px-3 py-2 text-left">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        {statusIcons[log.resultStatus]}
                        <span className="capitalize text-gray-700">{log.resultStatus}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-gray-800">
                      {automationLabels[log.automationType] || log.automationType}
                    </td>
                    <td className="px-3 py-2 text-gray-600">{log.triggerEvent}</td>
                    <td className="px-3 py-2 text-gray-600 max-w-xs truncate">{log.actionTaken}</td>
                    <td className="px-3 py-2 text-gray-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('pt-BR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

