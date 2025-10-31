import React, { useState } from 'react';
import { Zap, Play, Pause, Settings, CheckCircle, Clock, AlertTriangle, BarChart3 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface Workflow {
  id: string;
  name: string;
  description: string;
  trigger: string;
  actions: string[];
  status: 'active' | 'paused' | 'draft';
  executions: number;
  lastRun?: string;
  successRate: number;
}

export const WorkflowAutomation: React.FC = () => {
  const { showSuccess, showInfo } = useToast();
  const [workflows, setWorkflows] = useState<Workflow[]>([
    {
      id: '1',
      name: 'Notificação de Prazo',
      description: 'Enviar notificação quando tarefa está próxima do prazo',
      trigger: 'Tarefa com prazo em 2 dias',
      actions: ['Enviar email', 'Criar notificação', 'Atualizar status'],
      status: 'active',
      executions: 45,
      lastRun: '2024-03-10T14:30:00Z',
      successRate: 98.5
    },
    {
      id: '2',
      name: 'Backup Automático',
      description: 'Realizar backup automático dos dados do projeto',
      trigger: 'Diariamente às 02:00',
      actions: ['Exportar dados', 'Comprimir arquivos', 'Enviar para storage'],
      status: 'active',
      executions: 30,
      lastRun: '2024-03-10T02:00:00Z',
      successRate: 100
    },
    {
      id: '3',
      name: 'Relatório Semanal',
      description: 'Gerar e enviar relatório semanal de progresso',
      trigger: 'Toda segunda-feira às 08:00',
      actions: ['Gerar relatório', 'Enviar por email', 'Arquivar cópia'],
      status: 'active',
      executions: 12,
      lastRun: '2024-03-04T08:00:00Z',
      successRate: 95.2
    },
    {
      id: '4',
      name: 'Escalação de Riscos',
      description: 'Escalar riscos críticos para gerência',
      trigger: 'Risco crítico identificado',
      actions: ['Notificar gerente', 'Criar tarefa urgente', 'Agendar reunião'],
      status: 'paused',
      executions: 8,
      lastRun: '2024-03-05T16:20:00Z',
      successRate: 87.5
    }
  ]);

  const getStatusIcon = (status: Workflow['status']) => {
    switch (status) {
      case 'active':
        return <CheckCircle size={16} className="text-green-500" />;
      case 'paused':
        return <Pause size={16} className="text-yellow-500" />;
      default:
        return <Clock size={16} className="text-gray-500" />;
    }
  };

  const getStatusColor = (status: Workflow['status']) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'paused':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusLabel = (status: Workflow['status']) => {
    switch (status) {
      case 'active':
        return 'Ativo';
      case 'paused':
        return 'Pausado';
      default:
        return 'Rascunho';
    }
  };

  const handleToggleWorkflow = (workflow: Workflow) => {
    const newStatus = workflow.status === 'active' ? 'paused' : 'active';
    setWorkflows(prev => prev.map(w => 
      w.id === workflow.id ? { ...w, status: newStatus } : w
    ));
    showSuccess('Workflow Atualizado', `Workflow ${newStatus === 'active' ? 'ativado' : 'pausado'}`);
  };

  const handleRunWorkflow = (workflow: Workflow) => {
    showInfo('Executando Workflow', `Executando: ${workflow.name}`);
  };

  const activeWorkflows = workflows.filter(w => w.status === 'active').length;
  const totalExecutions = workflows.reduce((sum, w) => sum + w.executions, 0);
  const avgSuccessRate = workflows.reduce((sum, w) => sum + w.successRate, 0) / workflows.length;

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-lg">
            <Zap className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Automação de Workflows
          </h3>
        </div>
        
        <button
          onClick={() => showInfo('Novo Workflow', 'Criando novo workflow...')}
          className="bg-accent text-white px-4 py-2 rounded-lg hover:bg-accent-dark transition-colors flex items-center space-x-2"
        >
          <Zap size={16} />
          <span>Novo Workflow</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-xl border border-blue-200 dark:border-blue-700">
          <div className="flex items-center space-x-3">
            <Play size={24} className="text-blue-600" />
            <div>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{activeWorkflows}</div>
              <div className="text-sm text-blue-700 dark:text-blue-300">Workflows Ativos</div>
            </div>
          </div>
        </div>

        <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-xl border border-green-200 dark:border-green-700">
          <div className="flex items-center space-x-3">
            <BarChart3 size={24} className="text-green-600" />
            <div>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">{totalExecutions}</div>
              <div className="text-sm text-green-700 dark:text-green-300">Total de Execuções</div>
            </div>
          </div>
        </div>

        <div className="bg-purple-50 dark:bg-purple-900/20 p-6 rounded-xl border border-purple-200 dark:border-purple-700">
          <div className="flex items-center space-x-3">
            <CheckCircle size={24} className="text-purple-600" />
            <div>
              <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">{avgSuccessRate.toFixed(1)}%</div>
              <div className="text-sm text-purple-700 dark:text-purple-300">Taxa de Sucesso</div>
            </div>
          </div>
        </div>
      </div>

      {/* Workflows List */}
      <div className="space-y-4">
        {workflows.map((workflow) => (
          <div key={workflow.id} className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50 hover:shadow-lg transition-all duration-300">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h4 className="text-lg font-semibold text-primary dark:text-white">{workflow.name}</h4>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(workflow.status)}`}>
                    {getStatusIcon(workflow.status)}
                    <span className="ml-1">{getStatusLabel(workflow.status)}</span>
                  </span>
                </div>
                
                <p className="text-gray-600 dark:text-gray-300 mb-3">{workflow.description}</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-700 dark:text-gray-300">Trigger: </span>
                    <span className="text-gray-600 dark:text-gray-400">{workflow.trigger}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700 dark:text-gray-300">Ações: </span>
                    <span className="text-gray-600 dark:text-gray-400">{workflow.actions.join(', ')}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-6 mt-4 text-sm">
                  <div className="flex items-center space-x-1">
                    <BarChart3 size={14} className="text-blue-500" />
                    <span className="text-gray-600 dark:text-gray-300">{workflow.executions} execuções</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <CheckCircle size={14} className="text-green-500" />
                    <span className="text-gray-600 dark:text-gray-300">{workflow.successRate}% sucesso</span>
                  </div>
                  {workflow.lastRun && (
                    <div className="flex items-center space-x-1">
                      <Clock size={14} className="text-purple-500" />
                      <span className="text-gray-600 dark:text-gray-300">
                        Última: {new Date(workflow.lastRun).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleRunWorkflow(workflow)}
                  className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                  title="Executar Agora"
                >
                  <Play size={16} />
                </button>
                <button
                  onClick={() => handleToggleWorkflow(workflow)}
                  className={`p-2 rounded-lg transition-colors ${
                    workflow.status === 'active'
                      ? 'text-yellow-600 hover:text-yellow-700 hover:bg-yellow-50 dark:hover:bg-yellow-900/20'
                      : 'text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-900/20'
                  }`}
                  title={workflow.status === 'active' ? 'Pausar' : 'Ativar'}
                >
                  {workflow.status === 'active' ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <button
                  onClick={() => showInfo('Configurações', `Configurando: ${workflow.name}`)}
                  className="p-2 text-gray-600 hover:text-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 rounded-lg transition-colors"
                  title="Configurar"
                >
                  <Settings size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};