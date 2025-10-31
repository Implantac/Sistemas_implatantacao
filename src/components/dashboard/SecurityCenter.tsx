import React, { useState } from 'react';
import { Shield, TriangleAlert as AlertTriangle, Users, Lock, Activity, Eye, Settings, CircleCheck as CheckCircle } from 'lucide-react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';

interface SecurityEvent {
  id: string;
  type: 'login' | 'failed_login' | 'permission_change' | 'data_access';
  user: string;
  timestamp: string;
  severity: 'low' | 'medium' | 'high';
  location: string;
  description: string;
}

interface SecurityPolicy {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  lastUpdated: string;
}

export const SecurityCenter: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'events' | 'policies' | 'users'>('overview');

  const securityScore = 94;
  const securityTrend = '+2.3%';

  const recentEvents: SecurityEvent[] = [
    {
      id: '1',
      type: 'login',
      user: 'admin@empresa.com',
      timestamp: '2024-01-15 14:30:25',
      severity: 'low',
      location: 'São Paulo, BR',
      description: 'Login bem-sucedido'
    },
    {
      id: '2',
      type: 'failed_login',
      user: 'unknown@suspicious.com',
      timestamp: '2024-01-15 14:25:12',
      severity: 'high',
      location: 'Unknown',
      description: 'Tentativa de login falhada - IP bloqueado'
    },
    {
      id: '3',
      type: 'permission_change',
      user: 'gestor@empresa.com',
      timestamp: '2024-01-15 13:45:18',
      severity: 'medium',
      location: 'Rio de Janeiro, BR',
      description: 'Permissões de usuário alteradas'
    }
  ];

  const securityPolicies: SecurityPolicy[] = [
    {
      id: '1',
      name: 'Política de Senhas',
      description: 'Senhas devem ter no mínimo 8 caracteres',
      enabled: true,
      lastUpdated: '2024-01-10'
    },
    {
      id: '2',
      name: 'Autenticação 2FA',
      description: 'Obrigatória para administradores',
      enabled: true,
      lastUpdated: '2024-01-08'
    },
    {
      id: '3',
      name: 'Bloqueio por Tentativas',
      description: 'Bloquear após 5 tentativas falhadas',
      enabled: true,
      lastUpdated: '2024-01-05'
    }
  ];

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'text-red-600 bg-red-50';
      case 'medium': return 'text-yellow-600 bg-yellow-50';
      case 'low': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'login': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'failed_login': return <AlertTriangle className="w-4 h-4 text-red-600" />;
      case 'permission_change': return <Settings className="w-4 h-4 text-yellow-600" />;
      case 'data_access': return <Eye className="w-4 h-4 text-blue-600" />;
      default: return <Activity className="w-4 h-4 text-gray-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Shield className="w-8 h-8 text-blue-600" />
            Central de Segurança
          </h1>
          <p className="text-gray-600 mt-1">Monitore e gerencie a segurança do sistema</p>
        </div>
      </div>

      {/* Security Score */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Score de Segurança</p>
              <p className="text-3xl font-bold text-green-600">{securityScore}/100</p>
              <p className="text-sm text-green-600">{securityTrend} vs mês anterior</p>
            </div>
            <Shield className="w-12 h-12 text-green-600" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tentativas Falhadas</p>
              <p className="text-3xl font-bold text-red-600">3</p>
              <p className="text-sm text-gray-500">Últimas 24h</p>
            </div>
            <AlertTriangle className="w-12 h-12 text-red-600" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Usuários Ativos</p>
              <p className="text-3xl font-bold text-blue-600">24</p>
              <p className="text-sm text-gray-500">No sistema</p>
            </div>
            <Users className="w-12 h-12 text-blue-600" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Sessões Ativas</p>
              <p className="text-3xl font-bold text-purple-600">12</p>
              <p className="text-sm text-gray-500">Simultâneas</p>
            </div>
            <Activity className="w-12 h-12 text-purple-600" />
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', label: 'Visão Geral', icon: Shield },
            { id: 'events', label: 'Eventos', icon: Activity },
            { id: 'policies', label: 'Políticas', icon: Lock },
            { id: 'users', label: 'Usuários', icon: Users }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Eventos Recentes</h3>
            <div className="space-y-3">
              {recentEvents.slice(0, 5).map((event) => (
                <div key={event.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  {getEventIcon(event.type)}
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{event.description}</p>
                    <p className="text-xs text-gray-500">{event.user} • {event.timestamp}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(event.severity)}`}>
                    {event.severity}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Políticas Ativas</h3>
            <div className="space-y-3">
              {securityPolicies.map((policy) => (
                <div key={policy.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{policy.name}</p>
                    <p className="text-xs text-gray-500">{policy.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${policy.enabled ? 'bg-green-500' : 'bg-red-500'}`} />
                    <span className="text-xs text-gray-500">
                      {policy.enabled ? 'Ativa' : 'Inativa'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'events' && (
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Log de Eventos de Segurança</h3>
            <Button variant="outline" size="sm">
              Exportar Log
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Evento
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Usuário
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Localização
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Severidade
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Data/Hora
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recentEvents.map((event) => (
                  <tr key={event.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {getEventIcon(event.type)}
                        <span className="text-sm text-gray-900">{event.description}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {event.user}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {event.location}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(event.severity)}`}>
                        {event.severity}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {event.timestamp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {activeTab === 'policies' && (
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Políticas de Segurança</h3>
            <Button size="sm">
              Nova Política
            </Button>
          </div>
          <div className="space-y-4">
            {securityPolicies.map((policy) => (
              <div key={policy.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">{policy.name}</h4>
                    <p className="text-sm text-gray-500 mt-1">{policy.description}</p>
                    <p className="text-xs text-gray-400 mt-2">
                      Última atualização: {policy.lastUpdated}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      policy.enabled ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {policy.enabled ? 'Ativa' : 'Inativa'}
                    </span>
                    <Button variant="outline" size="sm">
                      Editar
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {activeTab === 'users' && (
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Gestão de Usuários</h3>
            <Button size="sm">
              Novo Usuário
            </Button>
          </div>
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">Funcionalidade de gestão de usuários em desenvolvimento</p>
          </div>
        </Card>
      )}
    </div>
  );
};