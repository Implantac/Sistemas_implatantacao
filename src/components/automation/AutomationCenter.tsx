import React, { useState } from 'react';
import { Zap, Play, Pause, Settings, TrendingUp, Clock, CheckCircle, AlertCircle, Plus } from 'lucide-react';

const AutomationCenter = () => {
  const [activeAutomations, setActiveAutomations] = useState([
    {
      id: 1,
      name: 'Backup Automático',
      description: 'Backup diário dos dados às 02:00',
      status: 'active',
      lastRun: '2024-01-15 02:00',
      nextRun: '2024-01-16 02:00',
      success: 98.5,
      category: 'Sistema'
    },
    {
      id: 2,
      name: 'Relatório Financeiro',
      description: 'Envio automático de relatórios mensais',
      status: 'active',
      lastRun: '2024-01-01 09:00',
      nextRun: '2024-02-01 09:00',
      success: 100,
      category: 'Financeiro'
    },
    {
      id: 3,
      name: 'Limpeza de Logs',
      description: 'Remove logs antigos automaticamente',
      status: 'paused',
      lastRun: '2024-01-10 03:00',
      nextRun: 'Pausado',
      success: 95.2,
      category: 'Sistema'
    },
    {
      id: 4,
      name: 'Notificação de Projetos',
      description: 'Alerta sobre prazos de projetos',
      status: 'active',
      lastRun: '2024-01-15 08:00',
      nextRun: '2024-01-16 08:00',
      success: 92.8,
      category: 'Projetos'
    }
  ]);

  const toggleAutomation = (id: number) => {
    setActiveAutomations(prev =>
      prev.map(automation =>
        automation.id === id
          ? { ...automation, status: automation.status === 'active' ? 'paused' : 'active' }
          : automation
      )
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600 bg-green-100';
      case 'paused': return 'text-yellow-600 bg-yellow-100';
      case 'error': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle className="w-4 h-4" />;
      case 'paused': return <Pause className="w-4 h-4" />;
      case 'error': return <AlertCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const totalAutomations = activeAutomations.length;
  const activeCount = activeAutomations.filter(a => a.status === 'active').length;
  const avgSuccess = activeAutomations.reduce((acc, a) => acc + a.success, 0) / totalAutomations;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Central de Automação</h1>
              <p className="text-gray-600">Gerencie e monitore todas as automações do sistema</p>
            </div>
            <button className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              <Plus className="w-4 h-4 mr-2" />
              Nova Automação
            </button>
          </div>
        </div>

        {/* Métricas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total de Automações</p>
                <p className="text-2xl font-bold text-gray-900">{totalAutomations}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <Zap className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Ativas</p>
                <p className="text-2xl font-bold text-green-600">{activeCount}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <Play className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Taxa de Sucesso</p>
                <p className="text-2xl font-bold text-blue-600">{avgSuccess.toFixed(1)}%</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <TrendingUp className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Tempo Economizado</p>
                <p className="text-2xl font-bold text-purple-600">156h</p>
                <p className="text-xs text-gray-500">este mês</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-lg">
                <Clock className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Lista de Automações */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Automações Configuradas</h2>
          </div>

          <div className="divide-y divide-gray-200">
            {activeAutomations.map((automation) => (
              <div key={automation.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-medium text-gray-900">{automation.name}</h3>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(automation.status)}`}>
                        {getStatusIcon(automation.status)}
                        <span className="ml-1 capitalize">{automation.status === 'active' ? 'Ativa' : 'Pausada'}</span>
                      </span>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-blue-600 bg-blue-100">
                        {automation.category}
                      </span>
                    </div>
                    
                    <p className="text-gray-600 mb-3">{automation.description}</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Última execução:</span>
                        <p className="font-medium text-gray-900">{automation.lastRun}</p>
                      </div>
                      <div>
                        <span className="text-gray-500">Próxima execução:</span>
                        <p className="font-medium text-gray-900">{automation.nextRun}</p>
                      </div>
                      <div>
                        <span className="text-gray-500">Taxa de sucesso:</span>
                        <p className="font-medium text-green-600">{automation.success}%</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 ml-6">
                    <button
                      onClick={() => toggleAutomation(automation.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        automation.status === 'active'
                          ? 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200'
                          : 'bg-green-100 text-green-600 hover:bg-green-200'
                      }`}
                      title={automation.status === 'active' ? 'Pausar' : 'Ativar'}
                    >
                      {automation.status === 'active' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    
                    <button className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors" title="Configurações">
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Templates de Automação */}
        <div className="mt-8 bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Templates de Automação</h2>
            <p className="text-gray-600 mt-1">Crie rapidamente novas automações usando templates pré-configurados</p>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  name: 'Onboarding de Clientes',
                  description: 'Sequência automática de boas-vindas para novos clientes',
                  icon: '👋',
                  category: 'CRM'
                },
                {
                  name: 'Cobrança Automática',
                  description: 'Envio de lembretes e cobranças de faturas em atraso',
                  icon: '💰',
                  category: 'Financeiro'
                },
                {
                  name: 'Monitoramento de Sistema',
                  description: 'Alertas automáticos sobre performance e disponibilidade',
                  icon: '🔍',
                  category: 'Sistema'
                }
              ].map((template, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer">
                  <div className="text-2xl mb-3">{template.icon}</div>
                  <h3 className="font-medium text-gray-900 mb-2">{template.name}</h3>
                  <p className="text-sm text-gray-600 mb-3">{template.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-blue-600 bg-blue-100">
                      {template.category}
                    </span>
                    <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                      Usar Template
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AutomationCenter;