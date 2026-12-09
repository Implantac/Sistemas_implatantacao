import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock3, Pause, Play, RefreshCcw, Sparkles, Target, Zap } from 'lucide-react';
import type { OperationalPlaybook, OperationalPlaybookSnapshot } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../common/Card';
import { Button } from '../common/Button';

interface OperationalPlaybooksPanelProps {
  organizationId: string;
}

const sectorLabel: Record<OperationalPlaybook['sector'], string> = {
  support: 'Suporte',
  implementation: 'Implantação',
  customer_success: 'Customer Success',
  product: 'Produto',
  noc: 'NOC',
  pmo: 'PMO',
  operations: 'Operações',
};

const severityStyle = {
  low: 'bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300',
  medium: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
  high: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  critical: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
};

export const OperationalPlaybooksPanel: React.FC<OperationalPlaybooksPanelProps> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<OperationalPlaybookSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadSnapshot = async () => {
    try {
      setLoading(true);
      setSnapshot(await api.platform.getOperationalPlaybooks(organizationId));
    } catch (error) {
      console.error('Error loading operational playbooks:', error);
      showError('Falha nos playbooks', 'Não foi possível carregar as automações operacionais.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSnapshot();
  }, [organizationId]);

  const playbookById = useMemo(
    () => new Map((snapshot?.playbooks || []).map((playbook) => [playbook.id, playbook])),
    [snapshot]
  );

  const handleToggle = async (playbook: OperationalPlaybook) => {
    try {
      setTogglingId(playbook.id);
      await api.platform.updateOperationalPlaybook(playbook.id, { isActive: !playbook.isActive });
      await loadSnapshot();
      showSuccess(playbook.isActive ? 'Playbook pausado' : 'Playbook ativado', playbook.name);
    } catch (error) {
      console.error('Error toggling playbook:', error);
      showError('Falha ao atualizar playbook', 'Não foi possível alterar o status desta automação.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleRun = async (playbookId: string, source: string) => {
    const playbook = playbookById.get(playbookId);
    if (!playbook) {
      return;
    }

    try {
      setRunningId(playbookId);
      await api.platform.runOperationalPlaybook(playbookId, { source, generatedAt: new Date().toISOString() });
      await loadSnapshot();
      showSuccess('Playbook executado', playbook.name);
    } catch (error) {
      console.error('Error running playbook:', error);
      showError('Falha ao executar playbook', 'Não foi possível registrar a execução.');
    } finally {
      setRunningId(null);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-64 animate-pulse rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900" />;
  }

  if (!snapshot) {
    return null;
  }

  return (
    <Card className="border border-gray-200/70 bg-white/95 dark:border-gray-700 dark:bg-gray-800/90">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-violet-100 p-3 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
              <Zap size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                Playbooks operacionais
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Automações recomendadas pela operação</h2>
            </div>
          </div>
          <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-300">
            Regras multi-tenant com execução auditável e recomendações baseadas nos sinais atuais.
          </p>
        </div>

        <Button variant="secondary" onClick={() => void loadSnapshot()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Playbooks', value: snapshot.summary.totalPlaybooks },
          { label: 'Ativos', value: snapshot.summary.activePlaybooks },
          { label: 'Recomendações', value: snapshot.summary.recommendations },
          { label: 'Execuções hoje', value: snapshot.summary.runsToday },
          { label: 'Horas/mês', value: snapshot.summary.estimatedHoursSavedMonth },
          { label: 'Sucesso médio', value: `${snapshot.summary.averageSuccessRate}%` },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/70">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{item.label}</p>
            <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-violet-100 bg-violet-50 p-4 dark:border-violet-900/50 dark:bg-violet-950/20">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles size={18} className="text-violet-600 dark:text-violet-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Recomendações ativas</h3>
          </div>
          <div className="space-y-3">
            {snapshot.recommendations.map((recommendation) => (
              <div key={recommendation.playbookId} className="rounded-xl bg-white p-3 dark:bg-gray-950">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white">{recommendation.title}</h4>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{recommendation.description}</p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{recommendation.expectedImpact}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold uppercase ${severityStyle[recommendation.severity]}`}>
                    {recommendation.severity}
                  </span>
                </div>
                <div className="mt-3 flex justify-end">
                  <Button
                    size="sm"
                    onClick={() => void handleRun(recommendation.playbookId, 'recommendation')}
                    loading={runningId === recommendation.playbookId}
                  >
                    <Play size={14} />
                    Executar
                  </Button>
                </div>
              </div>
            ))}
            {snapshot.recommendations.length === 0 && (
              <p className="rounded-xl bg-white px-3 py-2 text-sm text-gray-600 dark:bg-gray-950 dark:text-gray-300">
                Sem recomendações críticas no momento.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/70">
          <div className="mb-3 flex items-center gap-2">
            <Target size={18} className="text-blue-600 dark:text-blue-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Sinais monitorados</h3>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {snapshot.signals.map((signal) => (
              <div key={signal.key} className="rounded-xl bg-white px-3 py-2 dark:bg-gray-950">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-gray-600 dark:text-gray-300">{signal.label}</p>
                  <span className={`rounded-full px-2 py-1 text-[11px] font-semibold uppercase ${severityStyle[signal.severity]}`}>
                    {signal.severity}
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{signal.value}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <section>
          <div className="mb-3 flex items-center gap-2">
            <Zap size={18} className="text-violet-600 dark:text-violet-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Catálogo de playbooks</h3>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {snapshot.playbooks.map((playbook) => (
              <div key={playbook.id} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/70">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white">{playbook.name}</h4>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{sectorLabel[playbook.sector]}</p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-[11px] font-semibold uppercase ${
                    playbook.isActive
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-950 dark:text-gray-300'
                  }`}>
                    {playbook.isActive ? 'ativo' : 'pausado'}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-300">{playbook.description}</p>
                <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-xl bg-white px-3 py-2 dark:bg-gray-950">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Economia</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{playbook.estimatedMinutesSaved} min</p>
                  </div>
                  <div className="rounded-xl bg-white px-3 py-2 dark:bg-gray-950">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Sucesso</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{playbook.successRate}%</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleToggle(playbook)}
                    loading={togglingId === playbook.id}
                  >
                    {playbook.isActive ? <Pause size={14} /> : <CheckCircle2 size={14} />}
                    {playbook.isActive ? 'Pausar' : 'Ativar'}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => void handleRun(playbook.id, 'manual')}
                    loading={runningId === playbook.id}
                    disabled={!playbook.isActive}
                  >
                    <Play size={14} />
                    Executar
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/70">
          <div className="mb-3 flex items-center gap-2">
            <Clock3 size={18} className="text-gray-600 dark:text-gray-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Execuções recentes</h3>
          </div>
          <div className="space-y-2">
            {snapshot.recentRuns.map((run) => (
              <div key={run.id} className="rounded-xl bg-white px-3 py-2 dark:bg-gray-950">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{run.playbookName}</p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {run.resultSummary || run.status} · {new Date(run.createdAt).toLocaleString('pt-BR')}
                </p>
              </div>
            ))}
            {snapshot.recentRuns.length === 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">Nenhuma execução registrada ainda.</p>
            )}
          </div>
        </section>
      </div>
    </Card>
  );
};
