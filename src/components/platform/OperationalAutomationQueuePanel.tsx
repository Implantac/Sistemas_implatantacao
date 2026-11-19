import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Play, RefreshCcw, Sparkles, XCircle } from 'lucide-react';
import type { OperationalAutomationQueueItem, OperationalAutomationSnapshot } from '../../types';
import { api } from '../../services/api';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { useToast } from '../../contexts/ToastContext';

interface OperationalAutomationQueuePanelProps {
  organizationId: string;
}

const typeLabel: Record<OperationalAutomationQueueItem['automationType'], string> = {
  support_kb_article: 'Artigo de conhecimento',
  release_notes: 'Release notes',
  daily_report: 'Relatório diário',
  action_plan: 'Plano de ação',
  churn_alert: 'Alerta de churn',
  upsell_opportunity: 'Oportunidade',
  training_update: 'Treinamento',
};

const statusLabel: Record<OperationalAutomationQueueItem['status'], string> = {
  suggested: 'Sugerida',
  queued: 'Na fila',
  running: 'Executando',
  done: 'Concluída',
  dismissed: 'Descartada',
};

export const OperationalAutomationQueuePanel: React.FC<OperationalAutomationQueuePanelProps> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<OperationalAutomationSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setSnapshot(await api.platform.getOperationalAutomationQueue(organizationId));
    } catch (error) {
      console.error('Error loading automation queue:', error);
      showError('Falha nas automações', 'Não foi possível carregar a fila operacional.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [organizationId]);

  const generate = async () => {
    try {
      setBusy(true);
      setSnapshot(await api.platform.generateOperationalAutomationQueue(organizationId));
      showSuccess('Sugestões geradas', 'A fila operacional foi atualizada com sinais recentes.');
    } catch (error) {
      console.error('Error generating automation queue:', error);
      showError('Falha ao gerar sugestões', 'Não foi possível analisar os sinais operacionais.');
    } finally {
      setBusy(false);
    }
  };

  const updateStatus = async (item: OperationalAutomationQueueItem, status: OperationalAutomationQueueItem['status']) => {
    try {
      setBusy(true);
      await api.platform.updateOperationalAutomationQueueItem(item.id, status);
      await loadData();
      showSuccess('Automação atualizada', `Item marcado como ${statusLabel[status].toLowerCase()}.`);
    } catch (error) {
      console.error('Error updating automation queue:', error);
      showError('Falha ao atualizar', 'Não foi possível atualizar a automação.');
    } finally {
      setBusy(false);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-64 animate-pulse rounded-3xl border border-violet-200 bg-violet-50 dark:border-violet-950 dark:bg-violet-950/20" />;
  }

  if (!snapshot) return null;

  return (
    <Card className="border border-violet-200 bg-violet-50/70 dark:border-violet-900/50 dark:bg-violet-950/10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-violet-100 p-3 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
              <Sparkles size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                Automação operacional
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Fila de sugestões e execução</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Centraliza recomendações para KB, release notes, relatório diário e planos de ação.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => void loadData()} loading={loading}>
            <RefreshCcw size={16} />
            Atualizar
          </Button>
          <Button onClick={() => void generate()} loading={busy}>
            <Sparkles size={16} />
            Gerar sugestões
          </Button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: 'Sugeridas', value: snapshot.summary.suggested, icon: Sparkles },
          { label: 'Na fila', value: snapshot.summary.queued, icon: Clock },
          { label: 'Concluídas', value: snapshot.summary.done, icon: CheckCircle2 },
          { label: 'Críticas', value: snapshot.summary.critical, icon: XCircle },
          { label: 'Min. poupados', value: snapshot.summary.estimatedMinutesSaved, icon: Play },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900/70">
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                <Icon size={15} />
                <p className="text-sm">{item.label}</p>
              </div>
              <p className="mt-2 text-xl font-bold text-gray-900 dark:text-white">{item.value}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        {snapshot.items.slice(0, 8).map((item) => (
          <div key={item.id} className="rounded-2xl bg-white p-4 dark:bg-gray-950">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                  {typeLabel[item.automationType]} · {item.priority}
                </p>
                <p className="mt-1 font-semibold text-gray-900 dark:text-white">{item.title}</p>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{item.recommendation}</p>
              </div>
              <div className="flex shrink-0 flex-col gap-2 md:items-end">
                <span className="rounded-full bg-violet-100 px-2 py-1 text-[11px] font-semibold uppercase text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
                  {statusLabel[item.status]}
                </span>
                {!['done', 'dismissed'].includes(item.status) && (
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => void updateStatus(item, 'queued')} loading={busy}>
                      Filar
                    </Button>
                    <Button variant="success" size="sm" onClick={() => void updateStatus(item, 'done')} loading={busy}>
                      Concluir
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {snapshot.items.length === 0 && (
          <p className="text-sm text-gray-600 dark:text-gray-300">Nenhuma sugestão operacional na fila.</p>
        )}
      </div>
    </Card>
  );
};
