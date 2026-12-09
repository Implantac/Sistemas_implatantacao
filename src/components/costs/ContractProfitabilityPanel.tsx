import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BadgePercent, LineChart, Plus, RefreshCcw, Wallet } from 'lucide-react';
import type { ClientContract, ContractCostAllocation, ContractManagementSnapshot, ContractProfitabilitySnapshot } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { PlatformGuard } from '../platform/PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { formatCurrency } from '../../utils/formatters';

const firstDayOfMonth = () => {
  const date = new Date();
  date.setDate(1);
  return date.toISOString().slice(0, 10);
};

const costTypeOptions = [
  { value: 'service', label: 'Serviço' },
  { value: 'support', label: 'Suporte' },
  { value: 'infrastructure', label: 'Infraestrutura' },
  { value: 'license', label: 'Licença' },
  { value: 'commission', label: 'Comissão' },
  { value: 'tax', label: 'Imposto' },
  { value: 'other', label: 'Outro' },
];

const recurrenceOptions = [
  { value: 'one_time', label: 'Único' },
  { value: 'monthly', label: 'Mensal' },
  { value: 'quarterly', label: 'Trimestral' },
  { value: 'annual', label: 'Anual' },
];

const statusLabel = {
  healthy: 'Saudável',
  watch: 'Atenção',
  critical: 'Crítica',
};

export const ContractProfitabilityPanel: React.FC = () => (
  <PlatformGuard title="Rentabilidade" description="Margem por contrato">
    {({ organizationId }) => <ContractProfitabilityContent organizationId={organizationId} />}
  </PlatformGuard>
);

const ContractProfitabilityContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<ContractProfitabilitySnapshot | null>(null);
  const [contracts, setContracts] = useState<ClientContract[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    contractId: '',
    costType: 'service' as ContractCostAllocation['costType'],
    title: '',
    amount: 0,
    competenceMonth: firstDayOfMonth(),
    recurrence: 'one_time' as ContractCostAllocation['recurrence'],
    notes: '',
  });

  const contractOptions = useMemo(
    () => contracts.map((contract) => ({ value: contract.id, label: `${contract.title} · ${contract.clientName || 'sem cliente'}` })),
    [contracts]
  );

  const loadData = async () => {
    try {
      setLoading(true);
      const [profitability, contractSnapshot]: [ContractProfitabilitySnapshot, ContractManagementSnapshot] = await Promise.all([
        api.platform.getContractProfitability(organizationId),
        api.platform.getContractManagement(organizationId),
      ]);
      setSnapshot(profitability);
      setContracts(contractSnapshot.contracts);
      if (!form.contractId && contractSnapshot.contracts[0]) {
        setForm((current) => ({ ...current, contractId: contractSnapshot.contracts[0].id }));
      }
    } catch (error) {
      console.error('Error loading profitability:', error);
      showError('Falha na rentabilidade', 'Não foi possível carregar a margem por contrato.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [organizationId]);

  const createAllocation = async () => {
    if (!form.contractId || !form.title.trim()) {
      showError('Custo incompleto', 'Selecione o contrato e informe o título do custo.');
      return;
    }
    try {
      setSaving(true);
      const contract = contracts.find((item) => item.id === form.contractId);
      await api.platform.createContractCostAllocation({
        organizationId,
        contractId: form.contractId,
        clientId: contract?.clientId,
        costType: form.costType,
        title: form.title.trim(),
        amount: Number(form.amount) || 0,
        competenceMonth: form.competenceMonth,
        recurrence: form.recurrence,
        notes: form.notes.trim() || undefined,
      });
      setForm((current) => ({ ...current, title: '', amount: 0, notes: '' }));
      await loadData();
      showSuccess('Custo registrado', 'A rentabilidade foi recalculada.');
    } catch (error) {
      console.error('Error creating allocation:', error);
      showError('Falha ao registrar custo', 'Verifique sua permissão financeira.');
    } finally {
      setSaving(false);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-72 animate-pulse rounded-lg border border-rose-200 bg-rose-50 dark:border-rose-950 dark:bg-rose-950/20" />;
  }

  if (!snapshot) return null;

  return (
    <Card className="border border-rose-200 bg-rose-50/70 dark:border-rose-900/50 dark:bg-rose-950/10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-rose-100 p-3 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              <BadgePercent size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-rose-700 dark:text-rose-300">
                Rentabilidade
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Margem por contrato e cliente</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Consolide receita, custos diretos e margem bruta por contrato.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadData()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Receita', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.totalRevenue || 0) : 'Restrito', icon: Wallet },
          { label: 'Custo', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.totalCost || 0) : 'Restrito', icon: Wallet },
          { label: 'Margem', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.grossMargin || 0) : 'Restrito', icon: BadgePercent },
          { label: 'Margem %', value: snapshot.canViewFinancial ? `${Number(snapshot.summary.grossMarginPercent || 0).toFixed(1)}%` : 'Restrito', icon: LineChart },
          { label: 'Baixa margem', value: snapshot.summary.lowMarginContracts, icon: AlertTriangle },
          { label: 'Analisados', value: snapshot.summary.contractsAnalyzed, icon: LineChart },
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
        <section>
          <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Contratos por margem</h3>
          <div className="space-y-3">
            {snapshot.contracts.slice(0, 10).map((contract) => (
              <div key={contract.contractId} className="rounded-lg bg-white p-4 dark:bg-gray-950">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{contract.contractTitle}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{contract.clientName || 'Sem cliente'}</p>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                      {snapshot.canViewFinancial
                        ? `${formatCurrency(Number(contract.revenue || 0))} receita · ${formatCurrency(Number(contract.cost || 0))} custo`
                        : 'Valores restritos'}
                    </p>
                  </div>
                  <div className="text-left md:text-right">
                    <span className="rounded-full bg-rose-100 px-2 py-1 text-[11px] font-semibold uppercase text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                      {statusLabel[contract.status]}
                    </span>
                    <p className="mt-2 font-semibold text-gray-900 dark:text-white">
                      {snapshot.canViewFinancial ? `${Number(contract.marginPercent || 0).toFixed(1)}%` : 'Restrito'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
            {snapshot.contracts.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Nenhum contrato analisado.</p>}
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Novo custo direto</h3>
          <div className="mt-4 space-y-3">
            <Select label="Contrato" value={form.contractId} onChange={(event) => setForm((current) => ({ ...current, contractId: event.target.value }))} options={contractOptions} placeholder="Selecione" />
            <Input label="Título" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
            <div className="grid gap-3 md:grid-cols-2">
              <Select label="Tipo" value={form.costType} onChange={(event) => setForm((current) => ({ ...current, costType: event.target.value as ContractCostAllocation['costType'] }))} options={costTypeOptions} />
              <Input label="Valor" type="number" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: Number(event.target.value) }))} />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Input label="Competência" type="date" value={form.competenceMonth} onChange={(event) => setForm((current) => ({ ...current, competenceMonth: event.target.value }))} />
              <Select label="Recorrência" value={form.recurrence} onChange={(event) => setForm((current) => ({ ...current, recurrence: event.target.value as ContractCostAllocation['recurrence'] }))} options={recurrenceOptions} />
            </div>
            <Input label="Observações" value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} />
            <Button onClick={() => void createAllocation()} loading={saving} className="w-full">
              <Plus size={16} />
              Registrar custo
            </Button>
          </div>
        </section>
      </div>
    </Card>
  );
};
