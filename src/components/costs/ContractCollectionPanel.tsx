import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Mail, Phone, Plus, RefreshCcw, ShieldAlert } from 'lucide-react';
import type { ContractCollectionAction, ContractCollectionSnapshot } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { PlatformGuard } from '../platform/PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { formatCurrency } from '../../utils/formatters';

const addDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 16);
};

const actionTypeOptions = [
  { value: 'reminder', label: 'Lembrete' },
  { value: 'email', label: 'E-mail' },
  { value: 'phone', label: 'Ligação' },
  { value: 'negotiation', label: 'Negociação' },
  { value: 'suspension_notice', label: 'Aviso de suspensão' },
  { value: 'legal_notice', label: 'Notificação formal' },
  { value: 'internal_note', label: 'Nota interna' },
];

const channelOptions = [
  { value: 'email', label: 'E-mail' },
  { value: 'phone', label: 'Telefone' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'meeting', label: 'Reunião' },
  { value: 'portal', label: 'Portal' },
  { value: 'internal', label: 'Interno' },
];

const statusOptions = [
  { value: 'planned', label: 'Planejada' },
  { value: 'sent', label: 'Enviada' },
  { value: 'answered', label: 'Respondida' },
  { value: 'promised', label: 'Promessa' },
  { value: 'resolved', label: 'Resolvida' },
  { value: 'cancelled', label: 'Cancelada' },
];

const statusLabel: Record<ContractCollectionAction['status'], string> = {
  planned: 'Planejada',
  sent: 'Enviada',
  answered: 'Respondida',
  promised: 'Promessa',
  resolved: 'Resolvida',
  cancelled: 'Cancelada',
};

export const ContractCollectionPanel: React.FC = () => (
  <PlatformGuard title="Cobrança" description="Régua de cobrança contratual">
    {({ organizationId }) => <ContractCollectionContent organizationId={organizationId} />}
  </PlatformGuard>
);

const ContractCollectionContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<ContractCollectionSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    invoiceId: '',
    actionType: 'reminder' as ContractCollectionAction['actionType'],
    channel: 'email' as ContractCollectionAction['channel'],
    status: 'planned' as ContractCollectionAction['status'],
    title: '',
    notes: '',
    nextActionAt: addDays(1),
    promisedPaymentDate: '',
  });

  const invoiceOptions = useMemo(
    () => (snapshot?.candidateInvoices || []).map((invoice) => ({
      value: invoice.id,
      label: `${invoice.invoiceNumber} · ${invoice.clientName || 'sem cliente'}`,
    })),
    [snapshot]
  );

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await api.platform.getContractCollections(organizationId);
      setSnapshot(data);
      if (!form.invoiceId && data.candidateInvoices[0]) {
        setForm((current) => ({ ...current, invoiceId: data.candidateInvoices[0].id }));
      }
    } catch (error) {
      console.error('Error loading collections:', error);
      showError('Falha na cobrança', 'Não foi possível carregar a régua de cobrança.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [organizationId]);

  const createAction = async () => {
    if (!form.invoiceId || !form.title.trim()) {
      showError('Ação incompleta', 'Selecione a fatura e informe o título da ação.');
      return;
    }
    try {
      setSaving(true);
      await api.platform.createContractCollectionAction({
        organizationId,
        invoiceId: form.invoiceId,
        actionType: form.actionType,
        channel: form.channel,
        status: form.status,
        title: form.title.trim(),
        notes: form.notes.trim() || undefined,
        nextActionAt: form.nextActionAt || undefined,
        promisedPaymentDate: form.promisedPaymentDate || undefined,
      });
      setForm((current) => ({ ...current, title: '', notes: '', nextActionAt: addDays(1), promisedPaymentDate: '' }));
      await loadData();
      showSuccess('Cobrança planejada', 'Ação incluída na régua de cobrança.');
    } catch (error) {
      console.error('Error creating collection action:', error);
      showError('Falha ao registrar ação', 'Verifique sua permissão financeira.');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (action: ContractCollectionAction, status: ContractCollectionAction['status']) => {
    try {
      setSaving(true);
      await api.platform.updateContractCollectionAction(action.id, { status });
      await loadData();
      showSuccess('Cobrança atualizada', `Ação marcada como ${statusLabel[status].toLowerCase()}.`);
    } catch (error) {
      console.error('Error updating collection action:', error);
      showError('Falha ao atualizar cobrança', 'Não foi possível atualizar a ação.');
    } finally {
      setSaving(false);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-72 animate-pulse rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-950 dark:bg-amber-950/20" />;
  }

  if (!snapshot) return null;

  return (
    <Card className="border border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-100 p-3 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
              <ShieldAlert size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                Régua de cobrança
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Follow-up de inadimplência</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Planeje contatos, registre promessas de pagamento e resoluções por fatura.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadData()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Faturas vencidas', value: snapshot.summary.overdueInvoices, icon: ShieldAlert },
          { label: 'Ações abertas', value: snapshot.summary.plannedActions, icon: Clock },
          { label: 'Promessas', value: snapshot.summary.promisedPayments, icon: Phone },
          { label: 'Resolvidas no mês', value: snapshot.summary.resolvedThisMonth, icon: CheckCircle2 },
          { label: 'Valor vencido', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.overdueAmount || 0) : 'Restrito', icon: ShieldAlert },
          { label: 'Valor prometido', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.promisedAmount || 0) : 'Restrito', icon: Mail },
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
          <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Ações de cobrança</h3>
          <div className="space-y-3">
            {snapshot.actions.slice(0, 10).map((action) => (
              <div key={action.id} className="rounded-lg bg-white p-4 dark:bg-gray-950">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{action.title}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {action.clientName || 'Sem cliente'} · {action.invoiceNumber || 'Fatura'}
                    </p>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                      {action.notes || action.contractTitle || 'Sem observações'}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 text-left md:items-end md:text-right">
                    <span className="rounded-full bg-amber-100 px-2 py-1 text-[11px] font-semibold uppercase text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                      {statusLabel[action.status]}
                    </span>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {snapshot.canViewFinancial ? formatCurrency(Number(action.invoiceAmount || 0)) : 'Valor restrito'}
                    </p>
                    {action.status !== 'resolved' && snapshot.canViewFinancial && (
                      <div className="flex gap-2">
                        <Button variant="secondary" size="sm" onClick={() => void updateStatus(action, 'promised')} loading={saving}>
                          Promessa
                        </Button>
                        <Button variant="success" size="sm" onClick={() => void updateStatus(action, 'resolved')} loading={saving}>
                          Resolver
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {snapshot.actions.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Nenhuma ação de cobrança registrada.</p>}
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Nova ação</h3>
          <div className="mt-4 space-y-3">
            <Select label="Fatura" value={form.invoiceId} onChange={(event) => setForm((current) => ({ ...current, invoiceId: event.target.value }))} options={invoiceOptions} placeholder="Selecione" />
            <Input label="Título" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
            <div className="grid gap-3 md:grid-cols-2">
              <Select label="Tipo" value={form.actionType} onChange={(event) => setForm((current) => ({ ...current, actionType: event.target.value as ContractCollectionAction['actionType'] }))} options={actionTypeOptions} />
              <Select label="Canal" value={form.channel} onChange={(event) => setForm((current) => ({ ...current, channel: event.target.value as ContractCollectionAction['channel'] }))} options={channelOptions} />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Select label="Status" value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as ContractCollectionAction['status'] }))} options={statusOptions} />
              <Input label="Próxima ação" type="datetime-local" value={form.nextActionAt} onChange={(event) => setForm((current) => ({ ...current, nextActionAt: event.target.value }))} />
            </div>
            <Input label="Promessa de pagamento" type="date" value={form.promisedPaymentDate} onChange={(event) => setForm((current) => ({ ...current, promisedPaymentDate: event.target.value }))} />
            <Input label="Observações" value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} />
            <Button onClick={() => void createAction()} loading={saving} className="w-full">
              <Plus size={16} />
              Registrar ação
            </Button>
          </div>
        </section>
      </div>
    </Card>
  );
};
