import React, { useState } from 'react';
import {
  Play,
  Plus,
  Trash2,
  Save,
  Settings,
  Zap,
  Clock,
  Mail,
  Bell,
  CheckCircle,
  AlertTriangle,
  GitBranch,
  Calendar,
  User,
  Database,
  Code,
  Filter
} from 'lucide-react';

interface WorkflowNode {
  id: string;
  type: 'trigger' | 'condition' | 'action' | 'delay';
  label: string;
  icon: React.ReactNode;
  config: Record<string, any>;
  position: { x: number; y: number };
}

interface Workflow {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  nodes: WorkflowNode[];
  connections: { from: string; to: string }[];
}

export const WorkflowBuilder: React.FC = () => {
  const [workflows, setWorkflows] = useState<Workflow[]>([
    {
      id: '1',
      name: 'Notificar tarefa atrasada',
      description: 'Envia notificação quando tarefa atrasa',
      enabled: true,
      nodes: [
        {
          id: 'trigger-1',
          type: 'trigger',
          label: 'Tarefa vence em',
          icon: <Clock size={20} />,
          config: { event: 'task_due', hours: 24 },
          position: { x: 50, y: 50 }
        },
        {
          id: 'action-1',
          type: 'action',
          label: 'Enviar email',
          icon: <Mail size={20} />,
          config: { to: 'assignee', template: 'task_reminder' },
          position: { x: 50, y: 150 }
        }
      ],
      connections: [{ from: 'trigger-1', to: 'action-1' }]
    }
  ]);

  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(workflows[0]);
  const [isEditing, setIsEditing] = useState(false);
  const [showNodePalette, setShowNodePalette] = useState(false);

  const nodeTemplates = [
    {
      type: 'trigger',
      label: 'Quando tarefa criada',
      icon: <Plus size={20} />,
      config: { event: 'task_created' }
    },
    {
      type: 'trigger',
      label: 'Quando status muda',
      icon: <GitBranch size={20} />,
      config: { event: 'status_changed' }
    },
    {
      type: 'trigger',
      label: 'Agendamento',
      icon: <Calendar size={20} />,
      config: { schedule: 'daily', time: '09:00' }
    },
    {
      type: 'condition',
      label: 'Se prioridade alta',
      icon: <AlertTriangle size={20} />,
      config: { field: 'priority', operator: 'equals', value: 'high' }
    },
    {
      type: 'condition',
      label: 'Se valor maior que',
      icon: <Filter size={20} />,
      config: { field: 'budget', operator: 'greater', value: 10000 }
    },
    {
      type: 'action',
      label: 'Enviar email',
      icon: <Mail size={20} />,
      config: { to: '', subject: '', body: '' }
    },
    {
      type: 'action',
      label: 'Criar notificação',
      icon: <Bell size={20} />,
      config: { message: '', users: [] }
    },
    {
      type: 'action',
      label: 'Atribuir usuário',
      icon: <User size={20} />,
      config: { userId: '' }
    },
    {
      type: 'action',
      label: 'Atualizar campo',
      icon: <Database size={20} />,
      config: { field: '', value: '' }
    },
    {
      type: 'action',
      label: 'Executar webhook',
      icon: <Code size={20} />,
      config: { url: '', method: 'POST', body: {} }
    },
    {
      type: 'delay',
      label: 'Aguardar',
      icon: <Clock size={20} />,
      config: { duration: 1, unit: 'hours' }
    }
  ];

  const addNode = (template: typeof nodeTemplates[0]) => {
    if (!selectedWorkflow) return;

    const newNode: WorkflowNode = {
      id: `${template.type}-${Date.now()}`,
      type: template.type as WorkflowNode['type'],
      label: template.label,
      icon: template.icon,
      config: { ...template.config },
      position: { x: 50, y: 50 + (selectedWorkflow.nodes.length * 100) }
    };

    setSelectedWorkflow({
      ...selectedWorkflow,
      nodes: [...selectedWorkflow.nodes, newNode]
    });

    setShowNodePalette(false);
  };

  const removeNode = (nodeId: string) => {
    if (!selectedWorkflow) return;

    setSelectedWorkflow({
      ...selectedWorkflow,
      nodes: selectedWorkflow.nodes.filter(n => n.id !== nodeId),
      connections: selectedWorkflow.connections.filter(
        c => c.from !== nodeId && c.to !== nodeId
      )
    });
  };

  const toggleWorkflow = (workflowId: string) => {
    setWorkflows(prev =>
      prev.map(w =>
        w.id === workflowId ? { ...w, enabled: !w.enabled } : w
      )
    );
  };

  const saveWorkflow = () => {
    if (!selectedWorkflow) return;

    setWorkflows(prev =>
      prev.map(w => (w.id === selectedWorkflow.id ? selectedWorkflow : w))
    );
    setIsEditing(false);
  };

  const createNewWorkflow = () => {
    const newWorkflow: Workflow = {
      id: Date.now().toString(),
      name: 'Nova Automação',
      description: 'Descreva sua automação',
      enabled: false,
      nodes: [],
      connections: []
    };

    setWorkflows(prev => [...prev, newWorkflow]);
    setSelectedWorkflow(newWorkflow);
    setIsEditing(true);
  };

  const getNodeColor = (type: WorkflowNode['type']) => {
    switch (type) {
      case 'trigger':
        return 'from-green-500 to-green-600 border-green-400';
      case 'condition':
        return 'from-yellow-500 to-yellow-600 border-yellow-400';
      case 'action':
        return 'from-blue-500 to-blue-600 border-blue-400';
      case 'delay':
        return 'from-purple-500 to-purple-600 border-purple-400';
      default:
        return 'from-gray-500 to-gray-600 border-gray-400';
    }
  };

  const getTypeLabel = (type: WorkflowNode['type']) => {
    const labels = {
      trigger: 'Gatilho',
      condition: 'Condição',
      action: 'Ação',
      delay: 'Atraso'
    };
    return labels[type];
  };

  return (
    <div className="h-full flex bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="w-80 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Automações
            </h3>
            <button
              onClick={createNewWorkflow}
              className="p-2 bg-accent text-white rounded-lg hover:bg-accent-dark transition-colors"
            >
              <Plus size={20} />
            </button>
          </div>

          <div className="flex items-center space-x-2 p-3 bg-gradient-to-r from-accent/10 to-accent-dark/10 rounded-lg">
            <Zap className="text-accent" size={20} />
            <div className="flex-1">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {workflows.filter(w => w.enabled).length} Ativas
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                de {workflows.length} automações
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {workflows.map(workflow => (
            <div
              key={workflow.id}
              onClick={() => setSelectedWorkflow(workflow)}
              className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${
                selectedWorkflow?.id === workflow.id
                  ? 'border-accent bg-accent/5'
                  : 'border-gray-200 dark:border-gray-700 hover:border-accent/50'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-1">
                    {workflow.name}
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {workflow.description}
                  </p>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWorkflow(workflow.id);
                  }}
                  className={`flex-shrink-0 ml-2 w-10 h-6 rounded-full transition-colors relative ${
                    workflow.enabled
                      ? 'bg-green-500'
                      : 'bg-gray-300 dark:bg-gray-600'
                  }`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                      workflow.enabled ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                <span>{workflow.nodes.length} passos</span>
                <span>•</span>
                <span className={workflow.enabled ? 'text-green-500' : ''}>
                  {workflow.enabled ? 'Ativa' : 'Inativa'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        {selectedWorkflow ? (
          <>
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-br from-accent to-accent-dark rounded-lg">
                  <Zap className="text-white" size={20} />
                </div>
                <div>
                  {isEditing ? (
                    <input
                      type="text"
                      value={selectedWorkflow.name}
                      onChange={(e) =>
                        setSelectedWorkflow({
                          ...selectedWorkflow,
                          name: e.target.value
                        })
                      }
                      className="text-lg font-bold bg-transparent border-b-2 border-accent focus:outline-none text-gray-900 dark:text-white"
                    />
                  ) : (
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      {selectedWorkflow.name}
                    </h3>
                  )}
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {selectedWorkflow.nodes.length} passos configurados
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {isEditing ? (
                  <button
                    onClick={saveWorkflow}
                    className="flex items-center space-x-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                  >
                    <Save size={18} />
                    <span>Salvar</span>
                  </button>
                ) : (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex items-center space-x-2 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent-dark transition-colors"
                  >
                    <Settings size={18} />
                    <span>Editar</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-2xl mx-auto space-y-6">
                {selectedWorkflow.nodes.length === 0 ? (
                  <div className="text-center py-12">
                    <Zap className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                      Nenhum passo adicionado
                    </h4>
                    <p className="text-gray-500 dark:text-gray-400 mb-6">
                      Clique em "Adicionar Passo" para começar
                    </p>
                    <button
                      onClick={() => setShowNodePalette(true)}
                      className="px-6 py-3 bg-accent text-white rounded-lg hover:bg-accent-dark transition-colors font-medium"
                    >
                      Adicionar Primeiro Passo
                    </button>
                  </div>
                ) : (
                  <>
                    {selectedWorkflow.nodes.map((node, index) => (
                      <div key={node.id} className="relative">
                        {index > 0 && (
                          <div className="absolute left-1/2 -top-6 w-0.5 h-6 bg-gradient-to-b from-gray-300 to-accent transform -translate-x-1/2" />
                        )}

                        <div className={`relative border-2 rounded-xl p-4 bg-gradient-to-br ${getNodeColor(
                          node.type
                        )} shadow-lg`}>
                          <div className="absolute -top-3 left-4 px-2 py-1 bg-white dark:bg-gray-800 rounded text-xs font-bold text-gray-700 dark:text-gray-300 border border-current">
                            {getTypeLabel(node.type)}
                          </div>

                          <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-3 flex-1">
                              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                                {node.icon}
                              </div>
                              <div className="text-white">
                                <h4 className="font-bold text-lg mb-1">
                                  {node.label}
                                </h4>
                                <div className="text-sm opacity-90">
                                  {Object.entries(node.config).map(([key, value]) => (
                                    <div key={key} className="flex items-center space-x-2">
                                      <span className="font-semibold">{key}:</span>
                                      <span>{String(value)}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {isEditing && (
                              <button
                                onClick={() => removeNode(node.id)}
                                className="p-2 bg-white/20 hover:bg-white/30 rounded-lg backdrop-blur-sm transition-colors"
                              >
                                <Trash2 size={18} className="text-white" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}

                    {isEditing && (
                      <button
                        onClick={() => setShowNodePalette(true)}
                        className="w-full py-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl hover:border-accent hover:bg-accent/5 transition-colors flex items-center justify-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-accent"
                      >
                        <Plus size={20} />
                        <span className="font-medium">Adicionar Passo</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Zap className="w-20 h-20 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400">
                Selecione uma automação
              </p>
            </div>
          </div>
        )}
      </div>

      {showNodePalette && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[80vh] flex flex-col overflow-hidden">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Adicionar Passo
              </h3>
              <button
                onClick={() => setShowNodePalette(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <Plus className="rotate-45" size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-2 gap-4">
                {nodeTemplates.map((template, index) => (
                  <button
                    key={index}
                    onClick={() => addNode(template)}
                    className="flex items-center space-x-3 p-4 border-2 border-gray-200 dark:border-gray-700 rounded-xl hover:border-accent hover:bg-accent/5 transition-all text-left"
                  >
                    <div className={`p-3 rounded-lg bg-gradient-to-br ${getNodeColor(
                      template.type as WorkflowNode['type']
                    )}`}>
                      {template.icon}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 dark:text-white">
                        {template.label}
                      </h4>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {getTypeLabel(template.type as WorkflowNode['type'])}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
