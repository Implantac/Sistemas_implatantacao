import React, { useEffect, useState } from 'react';
import { AlertTriangle, Beaker, CheckCircle2, ClipboardCheck, Play, RefreshCcw } from 'lucide-react';
import type { ProductBacklogItem, ProductQualityCheck, ProductQualitySnapshot } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Select } from '../common/Select';
import { Input } from '../common/Input';

interface ProductQualityPanelProps {
  organizationId: string;
  onChanged: () => Promise<void> | void;
}

const statusLabel: Record<ProductQualityCheck['status'], string> = {
  pending: 'Pendente',
  running: 'Executando',
  passed: 'Aprovado QA',
  failed: 'Reprovado',
  blocked: 'Bloqueado',
  approved: 'Registro legado não verificado',
};

const statusStyle: Record<ProductQualityCheck['status'], string> = {
  pending: 'bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300',
  running: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
  passed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  failed: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  blocked: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  approved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
};

export const ProductQualityPanel: React.FC<ProductQualityPanelProps> = ({ organizationId, onChanged }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<ProductQualitySnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    backlogItemId: '',
    stage: 'qa' as ProductQualityCheck['stage'],
    testPlan: '',
    evidenceUrl: '',
  });

  const loadSnapshot = async () => {
    try {
      setLoading(true);
      setSnapshot(await api.platform.getProductQuality(organizationId));
    } catch (error) {
      console.error('Error loading product quality:', error);
      showError('Falha em QA', 'Não foi possível carregar o painel de qualidade.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSnapshot();
  }, [organizationId]);

  const backlogOptions = (snapshot?.backlogWithoutChecks || []).map((item) => ({
    value: item.id,
    label: `${item.productName || 'Produto'} · ${item.title}`,
  }));

  const handleCreate = async () => {
    if (!form.backlogItemId) {
      showError('Item obrigatório', 'Selecione um item em QA ou homologação.');
      return;
    }

    try {
      setSavingId(form.backlogItemId);
      await api.platform.createProductQualityCheck(form.backlogItemId, {
        stage: form.stage,
        status: 'running',
        testPlan: form.testPlan.trim() || undefined,
        evidenceUrl: form.evidenceUrl.trim() || undefined,
      });
      setForm({ backlogItemId: '', stage: 'qa', testPlan: '', evidenceUrl: '' });
      await loadSnapshot();
      await onChanged();
      showSuccess('Ciclo iniciado', 'QA/homologação foi registrado para o item.');
    } catch (error) {
      console.error('Error creating quality check:', error);
      showError('Falha ao iniciar ciclo', 'Não foi possível criar a validação.');
    } finally {
      setSavingId(null);
    }
  };

  const handleStatus = async (check: ProductQualityCheck, status: ProductQualityCheck['status']) => {
    try {
      setSavingId(check.id);
      await api.platform.updateProductQualityCheck(check.id, { status });
      await loadSnapshot();
      await onChanged();
      showSuccess('Qualidade atualizada', `${check.backlogTitle || 'Item'}: ${statusLabel[status]}.`);
    } catch (error) {
      console.error('Error updating quality check:', error);
      showError('Falha ao atualizar QA', 'Não foi possível atualizar a validação.');
    } finally {
      setSavingId(null);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-64 animate-pulse rounded-lg border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900" />;
  }

  if (!snapshot) {
    return null;
  }

  return (
    <Card className="border border-indigo-200 bg-indigo-50/70 dark:border-indigo-900/50 dark:bg-indigo-950/10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-indigo-100 p-3 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
              <Beaker size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
                QA e homologação
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Evidências antes de produção</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Testes e bloqueios registrados. O aceite do cliente ainda não é verificável neste fluxo.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadSnapshot()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Score de qualidade', value: '—', tone: 'text-gray-600 dark:text-gray-300' },
          { label: 'Em QA', value: snapshot.summary.backlogInQa, tone: 'text-gray-900 dark:text-white' },
          { label: 'Homologação', value: snapshot.summary.backlogInHomologation, tone: 'text-gray-900 dark:text-white' },
          { label: 'Pendentes', value: snapshot.summary.pendingChecks, tone: 'text-amber-600 dark:text-amber-300' },
          { label: 'Bloqueados', value: snapshot.summary.blockedChecks, tone: 'text-rose-600 dark:text-rose-300' },
          { label: 'Aprovações legadas não verificadas', value: snapshot.summary.approvedChecks, tone: 'text-gray-600 dark:text-gray-300' },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900/70">
            <p className="text-sm text-gray-500 dark:text-gray-400">{item.label}</p>
            <p className={`mt-2 text-2xl font-bold ${item.tone}`}>{item.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <section>
          <div className="mb-3 flex items-center gap-2">
            <ClipboardCheck size={18} className="text-indigo-600 dark:text-indigo-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Ciclos de validação</h3>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {snapshot.checks.slice(0, 8).map((check) => (
              <div key={check.id} className="rounded-lg bg-white p-4 dark:bg-gray-950">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{check.backlogTitle}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {check.productName} · {check.stage === 'qa' ? 'QA interno' : 'Homologação'}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold uppercase ${statusStyle[check.status]}`}>
                    {statusLabel[check.status]}
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-gray-600 dark:text-gray-300">
                  {check.testPlan || check.blockerReason || 'Sem plano de teste detalhado.'}
                </p>
                {check.evidenceUrl && (
                  <a href={check.evidenceUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                    Abrir evidência
                  </a>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {check.stage === 'qa' && (
                    <Button size="sm" variant="secondary" onClick={() => void handleStatus(check, 'passed')} loading={savingId === check.id}>
                      <CheckCircle2 size={14} />
                      Passou QA
                    </Button>
                  )}
                  <Button size="sm" variant="warning" onClick={() => void handleStatus(check, 'blocked')} loading={savingId === check.id}>
                    <AlertTriangle size={14} />
                    Bloquear
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => void handleStatus(check, 'failed')} loading={savingId === check.id}>
                    Reprovar
                  </Button>
                </div>
              </div>
            ))}
            {snapshot.checks.length === 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">Nenhum ciclo de qualidade registrado ainda.</p>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
            <h3 className="font-semibold text-gray-900 dark:text-white">Iniciar ciclo</h3>
            <div className="mt-4 space-y-3">
              <Select
                label="Item"
                value={form.backlogItemId}
                onChange={(event) => {
                  const item = snapshot.backlogWithoutChecks.find((candidate: ProductBacklogItem) => candidate.id === event.target.value);
                  setForm((current) => ({
                    ...current,
                    backlogItemId: event.target.value,
                    stage: item?.status === 'homologation' ? 'homologation' : 'qa',
                  }));
                }}
                options={backlogOptions}
                placeholder="Selecione"
              />
              <Select
                label="Etapa"
                value={form.stage}
                onChange={(event) => setForm((current) => ({ ...current, stage: event.target.value as ProductQualityCheck['stage'] }))}
                options={[
                  { value: 'qa', label: 'QA interno' },
                  { value: 'homologation', label: 'Homologação' },
                ]}
              />
              <Input label="Plano de teste" value={form.testPlan} onChange={(event) => setForm((current) => ({ ...current, testPlan: event.target.value }))} />
              <Input label="URL da evidência" value={form.evidenceUrl} onChange={(event) => setForm((current) => ({ ...current, evidenceUrl: event.target.value }))} />
              <Button onClick={() => void handleCreate()} loading={savingId === form.backlogItemId} className="w-full">
                <Play size={16} />
                Iniciar validação
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-amber-100 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="mb-3 flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-600 dark:text-amber-300" />
              <h3 className="font-semibold text-gray-900 dark:text-white">Riscos de qualidade</h3>
            </div>
            <div className="space-y-2">
              {snapshot.riskRadar.slice(0, 5).map((risk) => (
                <p key={`${risk.title}-${risk.description}`} className="rounded-lg bg-white px-3 py-2 text-sm text-gray-700 dark:bg-gray-950 dark:text-gray-300">
                  <strong>{risk.title}:</strong> {risk.description}
                </p>
              ))}
              {snapshot.riskRadar.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Nenhum bloqueio de QA registrado nesta consulta; isso não certifica qualidade.</p>}
            </div>
          </div>
        </section>
      </div>
    </Card>
  );
};
