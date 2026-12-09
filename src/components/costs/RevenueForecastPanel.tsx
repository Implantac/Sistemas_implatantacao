import React, { useEffect, useState } from 'react';
import { BarChart3, Lock, Plus, RefreshCcw, TrendingUp, Wallet } from 'lucide-react';
import type { RevenueForecastScenario, RevenueForecastSnapshot } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { PlatformGuard } from '../platform/PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { formatCurrency } from '../../utils/formatters';

const scenarioOptions = [
  { value: 'conservative', label: 'Conservador' },
  { value: 'base', label: 'Base' },
  { value: 'aggressive', label: 'Agressivo' },
];

const scenarioLabel: Record<RevenueForecastScenario['scenarioType'], string> = {
  conservative: 'Conservador',
  base: 'Base',
  aggressive: 'Agressivo',
};

export const RevenueForecastPanel: React.FC = () => (
  <PlatformGuard title="Previsão de Receita" description="Forecast financeiro">
    {({ organizationId }) => <RevenueForecastContent organizationId={organizationId} />}
  </PlatformGuard>
);

const RevenueForecastContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<RevenueForecastSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: 'Cenário base',
    scenarioType: 'base' as RevenueForecastScenario['scenarioType'],
    horizonMonths: 6,
    collectionRate: 90,
    churnRate: 0,
    growthRate: 0,
    notes: '',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      setSnapshot(await api.platform.getRevenueForecast(organizationId));
    } catch (error) {
      console.error('Error loading revenue forecast:', error);
      showError('Falha na previsão', 'Não foi possível carregar a previsão de receita.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [organizationId]);

  const createScenario = async () => {
    if (!form.name.trim()) {
      showError('Cenário incompleto', 'Informe o nome do cenário.');
      return;
    }
    try {
      setSaving(true);
      await api.platform.createRevenueForecastScenario({
        organizationId,
        name: form.name.trim(),
        scenarioType: form.scenarioType,
        horizonMonths: Number(form.horizonMonths) || 6,
        collectionRate: Number(form.collectionRate) || 90,
        churnRate: Number(form.churnRate) || 0,
        growthRate: Number(form.growthRate) || 0,
        notes: form.notes.trim() || undefined,
      });
      await loadData();
      showSuccess('Cenário salvo', 'A previsão foi recalculada com o cenário mais recente.');
    } catch (error) {
      console.error('Error creating revenue scenario:', error);
      showError('Falha ao salvar cenário', 'Verifique sua permissão financeira.');
    } finally {
      setSaving(false);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-72 animate-pulse rounded-lg border border-indigo-200 bg-indigo-50 dark:border-indigo-950 dark:bg-indigo-950/20" />;
  }

  if (!snapshot) return null;

  const maxProjected = Math.max(...snapshot.buckets.map((bucket) => Number(bucket.projected || 0)), 1);

  return (
    <Card className="border border-indigo-200 bg-indigo-50/70 dark:border-indigo-900/50 dark:bg-indigo-950/10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-indigo-100 p-3 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
              <TrendingUp size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
                Previsão de receita
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Forecast e cenários financeiros</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Projeta recebíveis e receita recorrente a partir de faturas e contratos ativos.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadData()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Projetado', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.projectedRevenue || 0) : 'Restrito', icon: snapshot.canViewFinancial ? TrendingUp : Lock },
          { label: 'Em aberto', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.openReceivables || 0) : 'Restrito', icon: Wallet },
          { label: 'Recorrente', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.recurringBase || 0) : 'Restrito', icon: Wallet },
          { label: 'Em risco', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.atRiskRevenue || 0) : 'Restrito', icon: BarChart3 },
          { label: 'Contratos ativos', value: snapshot.summary.activeContracts, icon: Wallet },
          { label: 'Cenários', value: snapshot.summary.scenarioCount, icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900/70">
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                <Icon size={15} />
                <p className="text-sm">{item.label}</p>
              </div>
              <p className="mt-2 text-xl font-bold text-gray-900 dark:text-white">{item.value}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
        <section className="rounded-lg bg-white p-4 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Fluxo projetado</h3>
          <div className="mt-4 space-y-3">
            {snapshot.buckets.map((bucket) => (
              <div key={bucket.month}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-700 dark:text-gray-200">{bucket.label}</span>
                  <span className="text-gray-600 dark:text-gray-300">
                    {snapshot.canViewFinancial ? formatCurrency(Number(bucket.projected || 0)) : 'Restrito'}
                  </span>
                </div>
                <div className="h-3 rounded-full bg-gray-200 dark:bg-gray-800">
                  <div
                    className="h-3 rounded-full bg-indigo-600"
                    style={{ width: `${Math.max(4, (Number(bucket.projected || 0) / maxProjected) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {snapshot.scenarios.slice(0, 4).map((scenario) => (
              <div key={scenario.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                <p className="font-semibold text-gray-900 dark:text-white">{scenario.name}</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {scenarioLabel[scenario.scenarioType]} · {scenario.collectionRate}% cobrança · {scenario.horizonMonths} meses
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Novo cenário</h3>
          <div className="mt-4 space-y-3">
            <Input label="Nome" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
            <Select label="Tipo" value={form.scenarioType} onChange={(event) => setForm((current) => ({ ...current, scenarioType: event.target.value as RevenueForecastScenario['scenarioType'] }))} options={scenarioOptions} />
            <div className="grid gap-3 md:grid-cols-2">
              <Input label="Meses" type="number" value={form.horizonMonths} onChange={(event) => setForm((current) => ({ ...current, horizonMonths: Number(event.target.value) }))} />
              <Input label="% cobrança" type="number" value={form.collectionRate} onChange={(event) => setForm((current) => ({ ...current, collectionRate: Number(event.target.value) }))} />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Input label="% churn" type="number" value={form.churnRate} onChange={(event) => setForm((current) => ({ ...current, churnRate: Number(event.target.value) }))} />
              <Input label="% crescimento" type="number" value={form.growthRate} onChange={(event) => setForm((current) => ({ ...current, growthRate: Number(event.target.value) }))} />
            </div>
            <Input label="Notas" value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} />
            <Button onClick={() => void createScenario()} loading={saving} className="w-full">
              <Plus size={16} />
              Salvar cenário
            </Button>
          </div>
        </section>
      </div>
    </Card>
  );
};
