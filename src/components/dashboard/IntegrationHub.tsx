import React, { useState } from 'react';
import { Plug, CheckCircle, AlertCircle, Settings, RefreshCw as Refresh, Globe, Database, Mail, Calendar } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface Integration {
  id: string;
  name: string;
  description: string;
  provider: string;
  status: 'connected' | 'disconnected' | 'error' | 'syncing';
  lastSync?: string;
  syncFrequency: string;
  dataTypes: string[];
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
}

export const IntegrationHub: React.FC = () => {
  const { showSuccess, showInfo, showError } = useToast();
  const [integrations, setIntegrations] = useState<Integration[]>([
    {
      id: '1',
      name: 'Microsoft Teams',
      description: 'Integração com Teams para comunicação e notificações',
      provider: 'Microsoft',
      status: 'connected',
      lastSync: '2024-03-10T14:30:00Z',
      syncFrequency: 'Tempo real',
      dataTypes: ['Mensagens', 'Reuniões', 'Notificações'],
      icon: Mail,
      color: 'bg-blue-500'
    },
    {
      id: '2',
      name: 'Google Calendar',
      description: 'Sincronização de eventos e prazos com Google Calendar',
      provider: 'Google',
      status: 'connected',
      lastSync: '2024-03-10T13:45:00Z',
      syncFrequency: 'A cada 15 minutos',
      dataTypes: ['Eventos', 'Prazos', 'Reuniões'],
      icon: Calendar,
      color: 'bg-green-500'
    },
    {
      id: '3',
      name: 'Jira Software',
      description: 'Sincronização de tarefas e issues com Jira',
      provider: 'Atlassian',
      status: 'error',
      lastSync: '2024-03-09T10:20:00Z',
      syncFrequency: 'A cada hora',
      dataTypes: ['Tarefas', 'Issues', 'Sprints'],
      icon: Database,
      color: 'bg-blue-600'
    },
    {
      id: '4',
      name: 'Slack Workspace',
      description: 'Notificações e comunicação via Slack',
      provider: 'Slack',
      status: 'disconnected',
      lastSync: undefined,
      syncFrequency: 'Tempo real',
      dataTypes: ['Mensagens', 'Canais', 'Notificações'],
      icon: Globe,
      color: 'bg-purple-500'
    }
  ]);

  const getStatusIcon = (status: Integration['status']) => {
    switch (status) {
      case 'connected':
        return <CheckCircle size={16} className="text-green-500" />;
      case 'syncing':
        return <Refresh size={16} className="text-blue-500 animate-spin" />;
      case 'error':
        return <AlertCircle size={16} className="text-red-500" />;
      default:
        return <AlertCircle size={16} className="text-gray-500" />;
    }
  };

  const getStatusColor = (status: Integration['status']) => {
    switch (status) {
      case 'connected':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'syncing':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'error':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusLabel = (status: Integration['status']) => {
    switch (status) {
      case 'connected':
        return 'Conectado';
      case 'syncing':
        return 'Sincronizando';
      case 'error':
        return 'Erro';
      default:
        return 'Desconectado';
    }
  };

  const handleConnect = (integration: Integration) => {
    const newStatus = integration.status === 'connected' ? 'disconnected' : 'connected';
    
    setIntegrations(prev => prev.map(int => 
      int.id === integration.id 
        ? { 
            ...int, 
            status: newStatus,
            lastSync: newStatus === 'connected' ? new Date().toISOString() : int.lastSync
          }
        : int
    ));
    
    if (newStatus === 'connected') {
      showSuccess('Conectado', `${integration.name} conectado com sucesso!`);
    } else {
      showInfo('Desconectado', `${integration.name} desconectado`);
    }
  };

  const handleSync = (integration: Integration) => {
    setIntegrations(prev => prev.map(int => 
      int.id === integration.id 
        ? { ...int, status: 'syncing' }
        : int
    ));
    
    showInfo('Sincronizando', `Sincronizando dados do ${integration.name}...`);
    
    setTimeout(() => {
      setIntegrations(prev => prev.map(int => 
        int.id === integration.id 
          ? { ...int, status: 'connected', lastSync: new Date().toISOString() }
          : int
      ));
      showSuccess('Sincronização Concluída', `${integration.name} sincronizado com sucesso`);
    }, 3000);
  };

  const handleConfigure = (integration: Integration) => {
    showInfo('Configurações', `Abrindo configurações do ${integration.name}...`);
  };

  const connectedCount = integrations.filter(i => i.status === 'connected').length;
  const errorCount = integrations.filter(i => i.status === 'error').length;

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl shadow-lg">
            <Plug className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Central de Integrações
          </h3>
        </div>
        
        <button
          onClick={() => showInfo('Nova Integração', 'Explorando novas integrações...')}
          className="bg-accent text-white px-4 py-2 rounded-lg hover:bg-accent-dark transition-colors flex items-center space-x-2"
        >
          <Plug size={16} />
          <span>Nova Integração</span>
        </button>
      </div>

      {/* Integration Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-xl border border-green-200 dark:border-green-700">
          <div className="flex items-center space-x-3">
            <CheckCircle size={24} className="text-green-600" />
            <div>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">{connectedCount}</div>
              <div className="text-sm text-green-700 dark:text-green-300">Conectadas</div>
            </div>
          </div>
        </div>

        <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-xl border border-red-200 dark:border-red-700">
          <div className="flex items-center space-x-3">
            <AlertCircle size={24} className="text-red-600" />
            <div>
              <div className="text-2xl font-bold text-red-900 dark:text-red-100">{errorCount}</div>
              <div className="text-sm text-red-700 dark:text-red-300">Com Erro</div>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-xl border border-blue-200 dark:border-blue-700">
          <div className="flex items-center space-x-3">
            <Globe size={24} className="text-blue-600" />
            <div>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{integrations.length}</div>
              <div className="text-sm text-blue-700 dark:text-blue-300">Total Disponível</div>
            </div>
          </div>
        </div>
      </div>

      {/* Integrations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {integrations.map((integration) => {
          const Icon = integration.icon;
          return (
            <div key={integration.id} className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50 hover:shadow-lg transition-all duration-300">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className={`p-3 ${integration.color} rounded-xl shadow-lg`}>
                    <Icon size={24} className="text-white" />
                  </div>
                  <div>
                    <h4 className="text-lg font-semibold text-primary dark:text-white">{integration.name}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300">{integration.provider}</p>
                  </div>
                </div>
                
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(integration.status)}`}>
                  {getStatusIcon(integration.status)}
                  <span className="ml-1">{getStatusLabel(integration.status)}</span>
                </span>
              </div>

              <p className="text-gray-600 dark:text-gray-300 mb-4">{integration.description}</p>

              <div className="space-y-3 mb-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-300">Frequência de Sync:</span>
                  <span className="font-medium text-primary dark:text-white">{integration.syncFrequency}</span>
                </div>
                {integration.lastSync && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Última Sincronização:</span>
                    <span className="font-medium text-primary dark:text-white">
                      {new Date(integration.lastSync).toLocaleString('pt-BR')}
                    </span>
                  </div>
                )}
              </div>

              <div className="mb-4">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Tipos de Dados:</div>
                <div className="flex flex-wrap gap-2">
                  {integration.dataTypes.map((type) => (
                    <span key={type} className="bg-gray-100 dark:bg-gray-600 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full text-xs">
                      {type}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleConnect(integration)}
                  className={`flex-1 py-2 px-4 rounded-lg font-medium text-sm transition-colors ${
                    integration.status === 'connected'
                      ? 'bg-red-100 text-red-700 hover:bg-red-200'
                      : 'bg-green-100 text-green-700 hover:bg-green-200'
                  }`}
                >
                  {integration.status === 'connected' ? 'Desconectar' : 'Conectar'}
                </button>
                
                {integration.status === 'connected' && (
                  <button
                    onClick={() => handleSync(integration)}
                    className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                    title="Sincronizar"
                  >
                    <Refresh size={16} />
                  </button>
                )}
                
                <button
                  onClick={() => handleConfigure(integration)}
                  className="p-2 text-gray-600 hover:text-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 rounded-lg transition-colors"
                  title="Configurar"
                >
                  <Settings size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};