import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, FileText, Lock, Plus, RefreshCcw, Repeat, Wallet } from 'lucide-react';
import type { ClientAccount, ClientContract, ClientContractAdditive, ContractManagementSnapshot, SoftwareProduct } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { PlatformGuard } from '../platform/PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { formatCurrency } from '../../utils/formatters';

const today = () => new Date().toISOString().slice(0, 10);

const addMonths = (months: number) => {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return date.toISOString().slice(0, 10);
};

const contractTypeOptions = [
  { value: 'subscription', label: 'Assinatura' },
  { value: 'implementation', label: 'Implantação' },
  { value: 'support', label: 'Suporte' },
  { value: 'customization', label: 'Customização' },
  { value: 'service', label: 'Serviço' },
];

const additiveTypeOptions = [
  { value: 'scope', label: 'Escopo' },
  { value: 'value', label: 'Valor' },
  { value: 'term', label: 'Prazo' },
  { value: 'sla', label: 'SLA' },
  { value: 'cancellation', label: 'Cancelamento' },
  { value: 'other', label: 'Outro' },
];

export const ContractManagementPanel: React.FC = () => (
  <PlatformGuard title="Contratos" description="Governança contratual">
    {({ organizationId }) => <ContractManagementContent organizationId={organizationId} />}
  </PlatformGuard>
);

const ContractManagementContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<ContractManagementSnapshot | null>(null);
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [products, setProducts] = useState<SoftwareProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [contractForm, setContractForm] = useState({
    clientId: '',
    productId: '',
    contractNumber: '',
    title: '',
    contractType: 'subscription' as ClientContract['contractType'],
    status: 'active' as ClientContract['status'],
    startDate: today(),
    endDate: addMonths(12),
    renewalNoticeDays: 60,
    valueMonthly: 0,
    valueTotal: 0,
    recurrenceStatus: 'adimplente' as NonNullable<ClientContract['recurrenceStatus']>,
    renewalDate: addMonths(12),
    monthlyRecurringValue: 0,
    adjustmentIndex: 'IPCA',
    adjustmentMonth: new Date().getMonth() + 1,
  });
  const [additiveForm, setAdditiveForm] = useState({
    contractId: '',
    additiveNumber: '',
    title: '',
    additiveType: 'scope' as ClientContractAdditive['additiveType'],
    effectiveDate: today(),
    valueDelta: 0,
    description: '',
  });

  const clientOptions = useMemo(() => clients.map((client) => ({ value: client.id, label: client.company })), [clients]);
  const productOptions = useMemo(() => products.map((product) => ({ value: product.id, label: product.name })), [products]);
  const contractOptions = useMemo(() => (snapshot?.contracts || []).map((contract) => ({ value: contract.id, label: contract.title })), [snapshot]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [contracts, loadedClients, loadedProducts] = await Promise.all([
        api.platform.getContractManagement(organizationId),
        api.platform.getClients(organizationId),
        api.platform.getProducts(organizationId),
      ]);
      setSnapshot(contracts);
      setClients(loadedClients);
      setProducts(loadedProducts);
      if (!additiveForm.contractId && contracts.contracts[0]) {
        setAdditiveForm((current) => ({ ...current, contractId: contracts.contracts[0].id }));
      }
    } catch (error) {
      console.error('Error loading contracts:', error);
      showError('Falha nos contratos', 'Não foi possível carregar a gestão contratual.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [organizationId]);

  const handleCreateContract = async () => {
    if (!contractForm.contractNumber.trim() || !contractForm.title.trim()) {
      showError('Contrato incompleto', 'Informe número e título do contrato.');
      return;
    }
    try {
      setSaving(true);
      await api.platform.createClientContract({
        organizationId,
        clientId: contractForm.clientId || undefined,
        productId: contractForm.productId || undefined,
        contractNumber: contractForm.contractNumber.trim(),
        title: contractForm.title.trim(),
        contractType: contractForm.contractType,
        status: contractForm.status,
        startDate: contractForm.startDate,
        endDate: contractForm.endDate,
        renewalNoticeDays: Number(contractForm.renewalNoticeDays) || 60,
        valueMonthly: Number(contractForm.valueMonthly) || undefined,
        valueTotal: Number(contractForm.valueTotal) || undefined,
        recurrenceStatus: contractForm.recurrenceStatus,
        renewalDate: contractForm.renewalDate,
        monthlyRecurringValue: Number(contractForm.monthlyRecurringValue || contractForm.valueMonthly) || undefined,
        adjustmentIndex: contractForm.adjustmentIndex.trim() || undefined,
        adjustmentMonth: Number(contractForm.adjustmentMonth) || undefined,
        financialVisibility: 'restricted',
      });
      setContractForm({ clientId: '', productId: '', contractNumber: '', title: '', contractType: 'subscription', status: 'active', startDate: today(), endDate: addMonths(12), renewalNoticeDays: 60, valueMonthly: 0, valueTotal: 0, recurrenceStatus: 'adimplente', renewalDate: addMonths(12), monthlyRecurringValue: 0, adjustmentIndex: 'IPCA', adjustmentMonth: new Date().getMonth() + 1 });
      await loadData();
      showSuccess('Contrato salvo', 'Contrato registrado com alertas de renovação e reajuste.');
    } catch (error) {
      console.error('Error creating contract:', error);
      showError('Falha ao salvar contrato', 'Verifique sua permissão financeira.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAdditive = async () => {
    if (!additiveForm.contractId || !additiveForm.additiveNumber.trim() || !additiveForm.title.trim()) {
      showError('Aditivo incompleto', 'Selecione contrato, número e título.');
      return;
    }
    try {
      setSaving(true);
      await api.platform.createClientContractAdditive(additiveForm.contractId, {
        additiveNumber: additiveForm.additiveNumber.trim(),
        title: additiveForm.title.trim(),
        additiveType: additiveForm.additiveType,
        effectiveDate: additiveForm.effectiveDate,
        valueDelta: Number(additiveForm.valueDelta) || undefined,
        description: additiveForm.description.trim() || undefined,
      });
      setAdditiveForm((current) => ({ ...current, additiveNumber: '', title: '', valueDelta: 0, description: '' }));
      await loadData();
      showSuccess('Aditivo registrado', 'O histórico contratual foi atualizado.');
    } catch (error) {
      console.error('Error creating additive:', error);
      showError('Falha ao salvar aditivo', 'Verifique sua permissão financeira.');
    } finally {
      setSaving(false);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-72 animate-pulse rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-950 dark:bg-blue-950/20" />;
  }

  if (!snapshot) return null;

  return (
    <Card className="border border-blue-200 bg-blue-50/70 dark:border-blue-900/50 dark:bg-blue-950/10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-3 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
              <FileText size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">
                Gestão contratual
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Contratos, aditivos e renovações</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Controle de vigência, reajuste, alertas e valores restritos a administração/diretoria.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadData()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Ativos', value: snapshot.summary.activeContracts, icon: FileText },
          { label: 'A vencer', value: snapshot.summary.expiringSoon, icon: AlertTriangle },
          { label: 'Vencidos', value: snapshot.summary.overdueRenewals, icon: AlertTriangle },
          { label: 'Aditivos', value: snapshot.summary.pendingAdditives, icon: Repeat },
          { label: 'MRR', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.monthlyRecurringRevenue || 0) : 'Restrito', icon: snapshot.canViewFinancial ? Wallet : Lock },
          { label: 'ARR', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.annualRecurringRevenue || 0) : 'Restrito', icon: snapshot.canViewFinancial ? Wallet : Lock },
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
          <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Contratos</h3>
          <div className="grid gap-3 lg:grid-cols-2">
            {snapshot.contracts.slice(0, 8).map((contract) => (
              <div key={contract.id} className="rounded-lg bg-white p-4 dark:bg-gray-950">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{contract.title}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {contract.clientName || 'Sem cliente'} · {contract.contractNumber}
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-100 px-2 py-1 text-[11px] font-semibold uppercase text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                    {contract.status}
                  </span>
                </div>
                <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
                  {new Date(contract.startDate).toLocaleDateString('pt-BR')} a {new Date(contract.endDate).toLocaleDateString('pt-BR')}
                </p>
                <p className="mt-2 text-sm font-semibold text-gray-900 dark:text-white">
                  {snapshot.canViewFinancial ? formatCurrency(Number(contract.monthlyRecurringValue || contract.valueMonthly || 0)) : 'Valor restrito'}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className={`rounded-full px-2 py-1 font-semibold ${contract.recurrenceStatus === 'inadimplente' ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300'}`}>
                    {contract.recurrenceStatus === 'inadimplente' ? 'Inadimplente' : 'Adimplente'}
                  </span>
                  {contract.renewalDate && (
                    <span className="rounded-full bg-gray-100 px-2 py-1 font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      Renovação {new Date(`${contract.renewalDate}T00:00:00`).toLocaleDateString('pt-BR')}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {snapshot.contracts.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Nenhum contrato cadastrado.</p>}
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
            <h3 className="font-semibold text-gray-900 dark:text-white">Novo contrato</h3>
            <div className="mt-4 space-y-3">
              <Input label="Número" value={contractForm.contractNumber} onChange={(e) => setContractForm((c) => ({ ...c, contractNumber: e.target.value }))} />
              <Input label="Título" value={contractForm.title} onChange={(e) => setContractForm((c) => ({ ...c, title: e.target.value }))} />
              <Select label="Cliente" value={contractForm.clientId} onChange={(e) => setContractForm((c) => ({ ...c, clientId: e.target.value }))} options={clientOptions} placeholder="Selecione" />
              <Select label="Produto" value={contractForm.productId} onChange={(e) => setContractForm((c) => ({ ...c, productId: e.target.value }))} options={productOptions} placeholder="Selecione" />
              <Select label="Tipo" value={contractForm.contractType} onChange={(e) => setContractForm((c) => ({ ...c, contractType: e.target.value as ClientContract['contractType'] }))} options={contractTypeOptions} />
              <div className="grid gap-3 md:grid-cols-2">
                <Input label="Início" type="date" value={contractForm.startDate} onChange={(e) => setContractForm((c) => ({ ...c, startDate: e.target.value }))} />
                <Input label="Fim" type="date" value={contractForm.endDate} onChange={(e) => setContractForm((c) => ({ ...c, endDate: e.target.value }))} />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <Input label="Mensal" type="number" value={String(contractForm.valueMonthly)} onChange={(e) => setContractForm((c) => ({ ...c, valueMonthly: Number(e.target.value) }))} />
                <Input label="Total" type="number" value={String(contractForm.valueTotal)} onChange={(e) => setContractForm((c) => ({ ...c, valueTotal: Number(e.target.value) }))} />
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <Select
                  label="Recorrência"
                  value={contractForm.recurrenceStatus}
                  onChange={(e) => setContractForm((c) => ({ ...c, recurrenceStatus: e.target.value as NonNullable<ClientContract['recurrenceStatus']> }))}
                  options={[
                    { value: 'adimplente', label: 'Adimplente' },
                    { value: 'inadimplente', label: 'Inadimplente' },
                  ]}
                />
                <Input label="Data de renovação" type="date" value={contractForm.renewalDate} onChange={(e) => setContractForm((c) => ({ ...c, renewalDate: e.target.value }))} />
                <Input label="MRR" type="number" value={String(contractForm.monthlyRecurringValue)} onChange={(e) => setContractForm((c) => ({ ...c, monthlyRecurringValue: Number(e.target.value) }))} />
              </div>
              <Button onClick={() => void handleCreateContract()} loading={saving} className="w-full">
                <Plus size={16} />
                Salvar contrato
              </Button>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Novo aditivo</h3>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <Select label="Contrato" value={additiveForm.contractId} onChange={(e) => setAdditiveForm((c) => ({ ...c, contractId: e.target.value }))} options={contractOptions} placeholder="Selecione" />
            <Input label="Número" value={additiveForm.additiveNumber} onChange={(e) => setAdditiveForm((c) => ({ ...c, additiveNumber: e.target.value }))} />
            <Input label="Título" value={additiveForm.title} onChange={(e) => setAdditiveForm((c) => ({ ...c, title: e.target.value }))} />
            <Select label="Tipo" value={additiveForm.additiveType} onChange={(e) => setAdditiveForm((c) => ({ ...c, additiveType: e.target.value as ClientContractAdditive['additiveType'] }))} options={additiveTypeOptions} />
            <Input label="Data" type="date" value={additiveForm.effectiveDate} onChange={(e) => setAdditiveForm((c) => ({ ...c, effectiveDate: e.target.value }))} />
            <Input label="Variação de valor" type="number" value={String(additiveForm.valueDelta)} onChange={(e) => setAdditiveForm((c) => ({ ...c, valueDelta: Number(e.target.value) }))} />
          </div>
          <div className="mt-3">
            <Button onClick={() => void handleCreateAdditive()} loading={saving} variant="secondary">
              Registrar aditivo
            </Button>
          </div>
        </section>

        <section className="rounded-lg border border-amber-100 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
          <h3 className="font-semibold text-gray-900 dark:text-white">Alertas contratuais</h3>
          <div className="mt-3 space-y-2">
            {snapshot.alerts.slice(0, 8).map((alert) => (
              <div key={`${alert.contractId}-${alert.title}`} className="rounded-lg bg-white p-3 dark:bg-gray-950">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{alert.title}</p>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{alert.contractTitle} · {alert.description}</p>
              </div>
            ))}
            {snapshot.alerts.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Sem alertas contratuais no momento.</p>}
          </div>
        </section>
      </div>
    </Card>
  );
};
