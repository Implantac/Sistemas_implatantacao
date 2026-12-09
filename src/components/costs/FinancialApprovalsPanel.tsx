import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, FileCheck2, Plus, RefreshCcw, XCircle } from 'lucide-react';
import type { FinancialApprovalRequest, FinancialApprovalsSnapshot } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { PlatformGuard } from '../platform/PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { formatCurrency } from '../../utils/formatters';

const entityOptions = [
  { value: 'contract', label: 'Contrato' },
  { value: 'invoice', label: 'Fatura' },
  { value: 'collection', label: 'Cobrança' },
  { value: 'cost', label: 'Custo' },
  { value: 'forecast', label: 'Forecast' },
  { value: 'client', label: 'Cliente' },
];

const requestOptions = [
  { value: 'discount', label: 'Desconto' },
  { value: 'write_off', label: 'Baixa/perda' },
  { value: 'cost_exception', label: 'Exceção de custo' },
  { value: 'renewal_exception', label: 'Exceção renovação' },
  { value: 'payment_terms', label: 'Prazo pagamento' },
  { value: 'forecast_adjustment', label: 'Ajuste forecast' },
  { value: 'other', label: 'Outro' },
];

const priorityOptions = [
  { value: 'low', label: 'Baixa' },
  { value: 'medium', label: 'Média' },
  { value: 'high', label: 'Alta' },
  { value: 'critical', label: 'Crítica' },
];

const statusLabel: Record<FinancialApprovalRequest['status'], string> = {
  pending: 'Pendente',
  approved: 'Aprovada',
  rejected: 'Rejeitada',
  cancelled: 'Cancelada',
};

export const FinancialApprovalsPanel: React.FC = () => (
  <PlatformGuard title="Aprovações Financeiras" description="Governança financeira">
    {({ organizationId }) => <FinancialApprovalsContent organizationId={organizationId} />}
  </PlatformGuard>
);

const FinancialApprovalsContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<FinancialApprovalsSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    entityType: 'contract' as FinancialApprovalRequest['entityType'],
    requestType: 'discount' as FinancialApprovalRequest['requestType'],
    title: '',
    priority: 'medium' as FinancialApprovalRequest['priority'],
    amount: 0,
    financialImpact: 0,
    justification: '',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      setSnapshot(await api.platform.getFinancialApprovals(organizationId));
    } catch (error) {
      console.error('Error loading financial approvals:', error);
      showError('Falha nas aprovações', 'Não foi possível carregar aprovações financeiras.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [organizationId]);

  const createRequest = async () => {
    if (!form.title.trim()) {
      showError('Solicitação incompleta', 'Informe o título da aprovação.');
      return;
    }
    try {
      setSaving(true);
      await api.platform.createFinancialApprovalRequest({
        organizationId,
        entityType: form.entityType,
        requestType: form.requestType,
        title: form.title.trim(),
        priority: form.priority,
        amount: Number(form.amount) || undefined,
        financialImpact: Number(form.financialImpact) || undefined,
        justification: form.justification.trim() || undefined,
      });
      setForm((current) => ({ ...current, title: '', amount: 0, financialImpact: 0, justification: '' }));
      await loadData();
      showSuccess('Aprovação criada', 'Solicitação adicionada à fila financeira.');
    } catch (error) {
      console.error('Error creating approval:', error);
      showError('Falha ao criar aprovação', 'Verifique sua permissão financeira.');
    } finally {
      setSaving(false);
    }
  };

  const decide = async (request: FinancialApprovalRequest, status: 'approved' | 'rejected') => {
    try {
      setSaving(true);
      await api.platform.decideFinancialApprovalRequest(request.id, { status });
      await loadData();
      showSuccess('Aprovação atualizada', `Solicitação ${status === 'approved' ? 'aprovada' : 'rejeitada'}.`);
    } catch (error) {
      console.error('Error deciding approval:', error);
      showError('Falha na decisão', 'Não foi possível atualizar a aprovação.');
    } finally {
      setSaving(false);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-72 animate-pulse rounded-lg border border-cyan-200 bg-cyan-50 dark:border-cyan-950 dark:bg-cyan-950/20" />;
  }

  if (!snapshot) return null;

  return (
    <Card className="border border-cyan-200 bg-cyan-50/70 dark:border-cyan-900/50 dark:bg-cyan-950/10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-cyan-100 p-3 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300">
              <FileCheck2 size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
                Aprovações financeiras
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Descontos, exceções e decisões</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Centralize decisões financeiras críticas antes de afetar margem, forecast ou cobrança.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadData()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Pendentes', value: snapshot.summary.pending, icon: Clock },
          { label: 'Críticas', value: snapshot.summary.criticalPending, icon: FileCheck2 },
          { label: 'Aprovadas mês', value: snapshot.summary.approvedThisMonth, icon: CheckCircle2 },
          { label: 'Rejeitadas mês', value: snapshot.summary.rejectedThisMonth, icon: XCircle },
          { label: 'Impacto pendente', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.pendingImpact || 0) : 'Restrito', icon: Clock },
          { label: 'Impacto aprovado', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.approvedImpact || 0) : 'Restrito', icon: CheckCircle2 },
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
          <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Fila de aprovação</h3>
          <div className="space-y-3">
            {snapshot.requests.slice(0, 10).map((request) => (
              <div key={request.id} className="rounded-lg bg-white p-4 dark:bg-gray-950">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{request.title}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {request.requestType} · {request.priority}
                    </p>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                      {request.justification || 'Sem justificativa detalhada.'}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 text-left md:items-end md:text-right">
                    <span className="rounded-full bg-cyan-100 px-2 py-1 text-[11px] font-semibold uppercase text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300">
                      {statusLabel[request.status]}
                    </span>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {snapshot.canViewFinancial ? formatCurrency(Number(request.financialImpact || request.amount || 0)) : 'Valor restrito'}
                    </p>
                    {request.status === 'pending' && snapshot.canViewFinancial && (
                      <div className="flex gap-2">
                        <Button variant="success" size="sm" onClick={() => void decide(request, 'approved')} loading={saving}>
                          Aprovar
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => void decide(request, 'rejected')} loading={saving}>
                          Rejeitar
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {snapshot.requests.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Nenhuma aprovação registrada.</p>}
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Nova solicitação</h3>
          <div className="mt-4 space-y-3">
            <Input label="Título" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
            <div className="grid gap-3 md:grid-cols-2">
              <Select label="Entidade" value={form.entityType} onChange={(event) => setForm((current) => ({ ...current, entityType: event.target.value as FinancialApprovalRequest['entityType'] }))} options={entityOptions} />
              <Select label="Tipo" value={form.requestType} onChange={(event) => setForm((current) => ({ ...current, requestType: event.target.value as FinancialApprovalRequest['requestType'] }))} options={requestOptions} />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Select label="Prioridade" value={form.priority} onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value as FinancialApprovalRequest['priority'] }))} options={priorityOptions} />
              <Input label="Valor" type="number" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: Number(event.target.value) }))} />
            </div>
            <Input label="Impacto financeiro" type="number" value={form.financialImpact} onChange={(event) => setForm((current) => ({ ...current, financialImpact: Number(event.target.value) }))} />
            <Input label="Justificativa" value={form.justification} onChange={(event) => setForm((current) => ({ ...current, justification: event.target.value }))} />
            <Button onClick={() => void createRequest()} loading={saving} className="w-full">
              <Plus size={16} />
              Solicitar aprovação
            </Button>
          </div>
        </section>
      </div>
    </Card>
  );
};
