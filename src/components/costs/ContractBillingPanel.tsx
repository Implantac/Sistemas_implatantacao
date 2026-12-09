import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, CreditCard, Lock, Plus, RefreshCcw, ReceiptText } from 'lucide-react';
import type { ClientContract, ContractBillingSnapshot, ContractInvoice, ContractManagementSnapshot } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { PlatformGuard } from '../platform/PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { formatCurrency } from '../../utils/formatters';

const today = () => new Date().toISOString().slice(0, 10);

const firstDayOfMonth = () => {
  const date = new Date();
  date.setDate(1);
  return date.toISOString().slice(0, 10);
};

const addDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const statusOptions = [
  { value: 'draft', label: 'Rascunho' },
  { value: 'open', label: 'Aberta' },
  { value: 'overdue', label: 'Vencida' },
  { value: 'paid', label: 'Paga' },
  { value: 'cancelled', label: 'Cancelada' },
];

const statusLabel: Record<ContractInvoice['status'], string> = {
  draft: 'Rascunho',
  open: 'Aberta',
  overdue: 'Vencida',
  paid: 'Paga',
  cancelled: 'Cancelada',
};

export const ContractBillingPanel: React.FC = () => (
  <PlatformGuard title="Faturamento" description="Recebíveis por contrato">
    {({ organizationId }) => <ContractBillingContent organizationId={organizationId} />}
  </PlatformGuard>
);

const ContractBillingContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<ContractBillingSnapshot | null>(null);
  const [contracts, setContracts] = useState<ClientContract[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    contractId: '',
    invoiceNumber: '',
    referenceMonth: firstDayOfMonth(),
    dueDate: addDays(10),
    amount: 0,
    status: 'open' as ContractInvoice['status'],
    paymentMethod: '',
    notes: '',
  });

  const contractOptions = useMemo(
    () => contracts.map((contract) => ({ value: contract.id, label: `${contract.title} · ${contract.clientName || 'sem cliente'}` })),
    [contracts]
  );

  const loadData = async () => {
    try {
      setLoading(true);
      const [billing, contractSnapshot]: [ContractBillingSnapshot, ContractManagementSnapshot] = await Promise.all([
        api.platform.getContractBilling(organizationId),
        api.platform.getContractManagement(organizationId),
      ]);
      setSnapshot(billing);
      setContracts(contractSnapshot.contracts);
      const firstContract = contractSnapshot.contracts[0];
      if (!invoiceForm.contractId && firstContract) {
        setInvoiceForm((current) => ({
          ...current,
          contractId: firstContract.id,
          amount: Number(firstContract.valueMonthly || 0),
        }));
      }
    } catch (error) {
      console.error('Error loading contract billing:', error);
      showError('Falha no faturamento', 'Não foi possível carregar recebíveis contratuais.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [organizationId]);

  const handleContractChange = (contractId: string) => {
    const contract = contracts.find((item) => item.id === contractId);
    setInvoiceForm((current) => ({
      ...current,
      contractId,
      amount: Number(contract?.valueMonthly || current.amount || 0),
    }));
  };

  const handleCreateInvoice = async () => {
    if (!invoiceForm.contractId || !invoiceForm.invoiceNumber.trim() || !invoiceForm.dueDate) {
      showError('Fatura incompleta', 'Selecione contrato, número e vencimento.');
      return;
    }
    try {
      setSaving(true);
      const contract = contracts.find((item) => item.id === invoiceForm.contractId);
      await api.platform.createContractInvoice({
        organizationId,
        contractId: invoiceForm.contractId,
        clientId: contract?.clientId,
        invoiceNumber: invoiceForm.invoiceNumber.trim(),
        referenceMonth: invoiceForm.referenceMonth,
        dueDate: invoiceForm.dueDate,
        amount: Number(invoiceForm.amount) || 0,
        status: invoiceForm.status,
        paymentMethod: invoiceForm.paymentMethod.trim() || undefined,
        notes: invoiceForm.notes.trim() || undefined,
      });
      setInvoiceForm((current) => ({ ...current, invoiceNumber: '', dueDate: addDays(10), notes: '' }));
      await loadData();
      showSuccess('Fatura registrada', 'Recebível contratual incluído no acompanhamento.');
    } catch (error) {
      console.error('Error creating invoice:', error);
      showError('Falha ao registrar fatura', 'Verifique sua permissão financeira.');
    } finally {
      setSaving(false);
    }
  };

  const markAsPaid = async (invoice: ContractInvoice) => {
    try {
      setSaving(true);
      await api.platform.updateContractInvoice(invoice.id, {
        status: 'paid',
        paidAt: new Date().toISOString(),
        paymentMethod: invoice.paymentMethod || 'manual',
      });
      await loadData();
      showSuccess('Baixa registrada', 'Fatura marcada como paga.');
    } catch (error) {
      console.error('Error updating invoice:', error);
      showError('Falha na baixa', 'Não foi possível atualizar a fatura.');
    } finally {
      setSaving(false);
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
              <ReceiptText size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                Faturamento contratual
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Recebíveis, vencimentos e baixas</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Acompanhe faturas por contrato com valores restritos a perfis financeiros.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadData()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Em aberto', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.openAmount || 0) : 'Restrito', icon: snapshot.canViewFinancial ? CreditCard : Lock },
          { label: 'Vencido', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.overdueAmount || 0) : 'Restrito', icon: AlertTriangle },
          { label: 'Pago no mês', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.paidThisMonth || 0) : 'Restrito', icon: CheckCircle2 },
          { label: 'Próx. 30 dias', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.forecastNext30Days || 0) : 'Restrito', icon: CreditCard },
          { label: 'Faturas abertas', value: snapshot.summary.openInvoices, icon: ReceiptText },
          { label: 'Faturas vencidas', value: snapshot.summary.overdueInvoices, icon: AlertTriangle },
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

      {snapshot.alerts.length > 0 && (
        <div className="mt-5 grid gap-3 lg:grid-cols-2">
          {snapshot.alerts.slice(0, 4).map((alert) => (
            <div key={alert.invoiceId} className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
              <p className="font-semibold text-amber-900 dark:text-amber-100">{alert.title}</p>
              <p className="mt-1 text-sm text-amber-800 dark:text-amber-200">{alert.description}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
        <section>
          <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Faturas recentes</h3>
          <div className="space-y-3">
            {snapshot.invoices.slice(0, 10).map((invoice) => (
              <div key={invoice.id} className="rounded-lg bg-white p-4 dark:bg-gray-950">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{invoice.invoiceNumber}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {invoice.clientName || 'Sem cliente'} · {invoice.contractTitle || 'Contrato'}
                    </p>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                      Vence em {new Date(invoice.dueDate).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 text-left md:items-end md:text-right">
                    <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold uppercase text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      {statusLabel[invoice.status]}
                    </span>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {snapshot.canViewFinancial ? formatCurrency(Number(invoice.amount || 0)) : 'Valor restrito'}
                    </p>
                    {invoice.status !== 'paid' && snapshot.canViewFinancial && (
                      <Button variant="secondary" size="sm" onClick={() => void markAsPaid(invoice)} loading={saving}>
                        <CheckCircle2 size={14} />
                        Baixar
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {snapshot.invoices.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Nenhuma fatura registrada.</p>}
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Nova fatura</h3>
          <div className="mt-4 space-y-3">
            <Select label="Contrato" value={invoiceForm.contractId} onChange={(e) => handleContractChange(e.target.value)} options={contractOptions} placeholder="Selecione" />
            <Input label="Número" value={invoiceForm.invoiceNumber} onChange={(e) => setInvoiceForm((current) => ({ ...current, invoiceNumber: e.target.value }))} />
            <div className="grid gap-3 md:grid-cols-2">
              <Input label="Referência" type="date" value={invoiceForm.referenceMonth} onChange={(e) => setInvoiceForm((current) => ({ ...current, referenceMonth: e.target.value }))} />
              <Input label="Vencimento" type="date" value={invoiceForm.dueDate} onChange={(e) => setInvoiceForm((current) => ({ ...current, dueDate: e.target.value }))} />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Input label="Valor" type="number" value={invoiceForm.amount} onChange={(e) => setInvoiceForm((current) => ({ ...current, amount: Number(e.target.value) }))} />
              <Select label="Status" value={invoiceForm.status} onChange={(e) => setInvoiceForm((current) => ({ ...current, status: e.target.value as ContractInvoice['status'] }))} options={statusOptions} />
            </div>
            <Input label="Forma de pagamento" value={invoiceForm.paymentMethod} onChange={(e) => setInvoiceForm((current) => ({ ...current, paymentMethod: e.target.value }))} />
            <Input label="Observações" value={invoiceForm.notes} onChange={(e) => setInvoiceForm((current) => ({ ...current, notes: e.target.value }))} />
            <Button onClick={() => void handleCreateInvoice()} loading={saving} className="w-full">
              <Plus size={16} />
              Registrar fatura
            </Button>
          </div>
        </section>
      </div>
    </Card>
  );
};
