import React, { useEffect, useState } from 'react';
import { AlertTriangle, HeartPulse, RefreshCcw, ShieldCheck, Sparkles, TrendingUp, Users } from 'lucide-react';
import type { CustomerHealthSnapshot } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../common/Card';
import { Button } from '../common/Button';

interface CustomerHealthPanelProps {
  organizationId: string;
}

const classificationLabel = {
  saudavel: 'Saudável',
  atencao: 'Atenção',
  critico: 'Crítico',
};

const riskLabel = {
  low: 'Baixo',
  medium: 'Médio',
  high: 'Alto',
  critical: 'Crítico',
};

const scoreTone = (score: number) => {
  if (score >= 75) return 'text-emerald-600 dark:text-emerald-300';
  if (score >= 55) return 'text-amber-600 dark:text-amber-300';
  return 'text-rose-600 dark:text-rose-300';
};

export const CustomerHealthPanel: React.FC<CustomerHealthPanelProps> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<CustomerHealthSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const loadSnapshot = async () => {
    try {
      setLoading(true);
      setSnapshot(await api.platform.getCustomerHealth(organizationId));
    } catch (error) {
      console.error('Error loading customer health:', error);
      showError('Falha no Health Score', 'Não foi possível calcular saúde da carteira.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSnapshot();
  }, [organizationId]);

  const handleCreateAction = async (action: CustomerHealthSnapshot['actionPlan'][number]) => {
    try {
      setSavingKey(`${action.clientId}-${action.title}`);
      await api.platform.createCustomerSuccessAction({
        organizationId,
        clientId: action.clientId,
        title: action.title,
        description: `${action.clientName} · ${action.ownerRole} · ${action.deadline}`,
        actionType: action.actionType,
        status: 'open',
        healthSignal: action.healthSignal,
        metadata: {
          source: 'customer_health',
          priority: action.priority,
        },
      });
      await loadSnapshot();
      showSuccess('Ação criada', `Customer Success recebeu uma ação para ${action.clientName}.`);
    } catch (error) {
      console.error('Error creating customer health action:', error);
      showError('Falha ao criar ação', 'Não foi possível gerar a ação de Customer Success.');
    } finally {
      setSavingKey(null);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-72 animate-pulse rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-950 dark:bg-emerald-950/20" />;
  }

  if (!snapshot) return null;

  return (
    <Card className="border border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-100 p-3 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <HeartPulse size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                Customer Success
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Health Score, churn e expansão</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Estimativa de carteira: considera suporte, SLA, projetos, treinamentos, ações e sinais opcionais de uso/NPS. É uma fórmula diferente da estimativa simplificada do Cliente 360; dados ausentes limitam a interpretação.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadSnapshot()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Score médio', value: snapshot.summary.averageHealthScore === null ? 'Sem dados' : `${snapshot.summary.averageHealthScore}/100`, icon: HeartPulse, tone: snapshot.summary.averageHealthScore === null ? 'text-gray-600 dark:text-gray-300' : scoreTone(snapshot.summary.averageHealthScore) },
          { label: 'Clientes ativos', value: snapshot.summary.activeClients, icon: Users, tone: 'text-gray-900 dark:text-white' },
          { label: 'Saudáveis', value: snapshot.summary.healthyClients, icon: ShieldCheck, tone: 'text-emerald-600 dark:text-emerald-300' },
          { label: 'Atenção', value: snapshot.summary.attentionClients, icon: AlertTriangle, tone: 'text-amber-600 dark:text-amber-300' },
          { label: 'Risco churn', value: snapshot.summary.highChurnRisk, icon: TrendingUp, tone: 'text-rose-600 dark:text-rose-300' },
          { label: 'Oportunidades', value: snapshot.summary.upsellOpportunities + snapshot.summary.crossSellOpportunities, icon: Sparkles, tone: 'text-blue-600 dark:text-blue-300' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900/70">
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                <Icon size={15} />
                <p className="text-sm">{item.label}</p>
              </div>
              <p className={`mt-2 text-2xl font-bold ${item.tone}`}>{item.value}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
        <section>
          <div className="mb-3 flex items-center gap-2">
            <HeartPulse size={18} className="text-emerald-700 dark:text-emerald-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Carteira ranqueada</h3>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {snapshot.clients.slice(0, 10).map((item) => (
              <div key={item.client.id} className="rounded-lg bg-white p-4 dark:bg-gray-950">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{item.client.company}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {item.client.segment || 'Sem segmento'} · {classificationLabel[item.classification]}
                    </p>
                  </div>
                  <span className={`text-2xl font-bold ${scoreTone(item.healthScore)}`}>{item.healthScore}</span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs text-gray-600 dark:text-gray-300">
                  <span>Churn {riskLabel[item.churnRiskLevel]}</span>
                  <span>Upsell {item.upsellScore}</span>
                  <span>Cross {item.crossSellScore}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {item.signals.slice(0, 4).map((signal) => (
                    <span key={signal} className="rounded-full bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                      {signal}
                    </span>
                  ))}
                </div>
              </div>
            ))}
            {snapshot.clients.length === 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">Nenhum cliente para calcular.</p>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-lg border border-rose-100 bg-rose-50 p-4 dark:border-rose-900/50 dark:bg-rose-950/20">
            <h3 className="font-semibold text-gray-900 dark:text-white">Radar de churn</h3>
            <div className="mt-3 space-y-2">
              {snapshot.riskRadar.slice(0, 6).map((risk) => (
                <div key={`${risk.clientId}-${risk.title}`} className="rounded-lg bg-white p-3 dark:bg-gray-950">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{risk.title}</p>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{risk.description}</p>
                </div>
              ))}
              {snapshot.riskRadar.length === 0 && (
                <p className="text-sm text-gray-600 dark:text-gray-300">Nenhum risco relevante no momento.</p>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
            <h3 className="font-semibold text-gray-900 dark:text-white">Oportunidades</h3>
            <div className="mt-3 space-y-2">
              {snapshot.opportunityRadar.slice(0, 6).map((opportunity) => (
                <div key={`${opportunity.clientId}-${opportunity.opportunityType}`} className="rounded-lg bg-white p-3 dark:bg-gray-950">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{opportunity.title}</p>
                    <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">{opportunity.score}</span>
                  </div>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{opportunity.description}</p>
                </div>
              ))}
              {snapshot.opportunityRadar.length === 0 && (
                <p className="text-sm text-gray-600 dark:text-gray-300">Sem oportunidades fortes agora.</p>
              )}
            </div>
          </div>
        </section>
      </div>

      <div className="mt-6 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
        <h3 className="font-semibold text-gray-900 dark:text-white">Plano de ação recomendado</h3>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          {snapshot.actionPlan.slice(0, 8).map((action) => (
            <div key={`${action.clientId}-${action.title}`} className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{action.title}</p>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                    {action.clientName} · {action.deadline}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void handleCreateAction(action)}
                  loading={savingKey === `${action.clientId}-${action.title}`}
                >
                  Criar ação
                </Button>
              </div>
            </div>
          ))}
          {snapshot.actionPlan.length === 0 && (
            <p className="text-sm text-gray-600 dark:text-gray-300">Nenhuma ação recomendada neste momento.</p>
          )}
        </div>
      </div>
    </Card>
  );
};
