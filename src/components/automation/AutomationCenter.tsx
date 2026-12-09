import React, { useState, useEffect } from 'react';
import { AutomationRule } from '../../types';
import { httpClient } from '../../lib/httpClient';
import { Zap, Play, Pause, Settings, TrendingUp, Clock, CheckCircle, Plus } from 'lucide-react';
import { EmptyState } from '../common/EmptyState';

const AutomationCenter = () => {
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = async () => {
    try {
      setLoading(true);
      const companyId = localStorage.getItem('companyId') || '';
      const response = await httpClient.get(`/api/automation/rules?companyId=${companyId}`);
      setRules(response.data);
    } catch (err) {
      setError('Failed to load rules');
    } finally {
      setLoading(false);
    }
  };

  const toggleRule = async (ruleId: string, isActive: boolean) => {
    try {
      await httpClient.patch(`/api/automation/rules/${ruleId}/toggle`, { isActive });
      fetchRules();
    } catch (err) {
      console.error('Toggle failed', err);
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-[400px]">Loading...</div>;
  if (error) return <div className="flex items-center justify-center min-h-[400px] text-red-600">Error: {error}</div>;

  const totalAutomations = rules.length;
  const activeCount = rules.filter(r => r.is_active).length;
  const avgSuccess = 98.5;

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
            <div className="flex items-center justify-center">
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
            {rules.length === 0 ? (
              <EmptyState title="Nenhuma regra configurada" subtitle="Crie sua primeira automação para começar a automatizar processos" />
            ) : (
              rules.map((rule) => (
                <div key={rule.id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-medium text-gray-900">{rule.name}</h3>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${rule.is_active ? 'text-green-600 bg-green-100' : 'text-yellow-600 bg-yellow-100'}`}>
                          {rule.is_active ? <CheckCircle className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                          <span className="ml-1">{rule.is_active ? 'Ativa' : 'Pausada'}</span>
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-blue-600 bg-blue-100">
                          Regra
                        </span>
                      </div>
                      
                      <p className="text-gray-600 mb-3">Trigger: {rule.event_type}</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Condições:</span>
                          <p className="font-medium text-gray-900">{Object.keys(rule.conditions).join(', ') || 'N/A'}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Ações:</span>
                          <p className="font-medium text-gray-900">{Object.keys(rule.actions).join(', ') || 'N/A'}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Empresa:</span>
                          <p className="font-medium text-blue-600">{rule.company_id.slice(0,8)}...</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 ml-6">
                      <button
                        onClick={() => toggleRule(rule.id, !rule.is_active)}
                        className={`p-2 rounded-lg transition-colors ${rule.is_active ? 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200' : 'bg-green-100 text-green-600 hover:bg-green-200'}`}
                        title={rule.is_active ? 'Pausar' : 'Ativar'}
                      >
                        {rule.is_active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>
                      
                      <button className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors" title="Configurações">
                        <Settings className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Templates */}
        <div className="mt-8 bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Templates Prontos</h2>
            <p className="text-gray-600 mt-1">Use templates para criar automações rapidamente</p>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { name: 'Onboarding Cliente', desc: 'Sequência completa boas-vindas', icon: '👋' },
              { name: 'Lembretes Faturas', desc: 'Cobrança automática atrasadas', icon: '💰' },
              { name: 'Monitor Sistema', desc: 'Alertas performance', icon: '🔍' }
            ].map((t, i) => (
              <div key={i} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-all cursor-pointer">
                <div className="text-3xl mb-3">{t.icon}</div>
                <h4 className="font-semibold mb-2">{t.name}</h4>
                <p className="text-sm text-gray-600 mb-4">{t.desc}</p>
                <button className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors text-sm">
                  Criar
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AutomationCenter;

