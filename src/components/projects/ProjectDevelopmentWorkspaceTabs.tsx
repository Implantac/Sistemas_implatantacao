import React, { useMemo, useState } from 'react';
import { Layers3, ListTodo, CalendarClock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { ProjectExecutionWorkspace } from '../../types';
import { Tabs } from '../common/Tabs';
import { Card } from '../common/Card';
import { StatusBadge } from '../common/StatusBadge';

export type ProjectDevelopmentTabId =
  | 'backlog'
  | 'sprints'
  | 'dev_fires'
  | 'roadmap'
  | 'overview';

interface ProjectDevelopmentWorkspaceTabsProps {
  workspace: ProjectExecutionWorkspace;
  activePhaseId: string | 'all';
  onRequestFocusPhase: (phaseId: string | 'all') => void;
}

const asDateKey = (value?: string | null) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
};

export const ProjectDevelopmentWorkspaceTabs: React.FC<ProjectDevelopmentWorkspaceTabsProps> = ({
  workspace,
  activePhaseId,
  onRequestFocusPhase,
}) => {
  const [selectedWindow, setSelectedWindow] = useState<'4w' | '8w' | '12w'>('4w');

  const { backlogTasks, doneTasks, plannedTasks, overdueTasks } = useMemo(() => {
    const backlog = workspace.tasks.filter((t) => !t.phaseId);
    const done = workspace.tasks.filter((t) => t.status === 'completed');
    const planned = workspace.tasks.filter((t) => t.status !== 'completed');

    const todayKey = new Date().toISOString().slice(0, 10);
    const overdue = workspace.tasks.filter(
      (t) =>
        Boolean(t.dueDate) &&
        asDateKey(t.dueDate) !== null &&
        String(asDateKey(t.dueDate)) < todayKey &&
        t.status !== 'completed'
    );

    return {
      backlogTasks: backlog,
      doneTasks: done,
      plannedTasks: planned,
      overdueTasks: overdue,
    };
  }, [workspace]);

  const sprintLikePhases = useMemo(() => {
    // MVP: transforma as fases operacionais em "sprint windows" por ordem e datas.
    // (Sprint real/SSOT será adicionado depois; aqui é só para cumprir o prompt com UI)
    const phases = [...workspace.phases].sort((a, b) => a.phaseOrder - b.phaseOrder);
    return phases.map((p) => {
      const startKey = asDateKey(p.startDate || null);
      const targetKey = asDateKey(p.targetDate || null);
      const completed = p.status === 'completed';
      return {
        phase: p,
        startKey,
        targetKey,
        completed,
      };
    });
  }, [workspace.phases]);

  const tabs = useMemo(() => {
    const tabDefs: Array<{
      id: ProjectDevelopmentTabId;
      label: string;
      icon?: React.ComponentType<{ size?: string | number; className?: string }>;
      content: React.ReactNode;
    }> = [
      {
        id: 'overview',
        label: 'Visão Geral',
        icon: Layers3,
        content: (
          <div className="space-y-5">
            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Módulo Desenvolvimento</p>
                  <h3 className="mt-1 text-xl font-bold text-gray-900 dark:text-white">Backlog e Execução por Fases</h3>
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                    MVP usando o workspace operacional (tarefas sem fase = backlog; tarefas por fase = planejamento).
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                    Backlog: {backlogTasks.length}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
                    Concluídas: {doneTasks.length}
                  </span>
                  <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 dark:bg-red-900/20 dark:text-red-300">
                    Atrasadas: {overdueTasks.length}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="flex items-center gap-2">
                <CalendarClock size={18} className="text-accent-600 dark:text-accent-300" />
                <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Janela (MVP)</h4>
              </div>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                {selectedWindow === '4w' ? 'Próximas 4 semanas' : selectedWindow === '8w' ? 'Próximas 8 semanas' : 'Próximas 12 semanas'}.
                Nesta etapa, a UI está alinhada às fases (não há persistência de sprints ainda).
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(['4w', '8w', '12w'] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setSelectedWindow(w)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
                      selectedWindow === w
                        ? 'bg-accent text-white'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
                    }`}
                  >
                    {w === '4w' ? '4 semanas' : w === '8w' ? '8 semanas' : '12 semanas'}
                  </button>
                ))}
              </div>
            </Card>
          </div>
        ),
      },
      {
        id: 'backlog',
        label: 'Backlog',
        icon: ListTodo,
        content: (
          <div className="space-y-4">
            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ListTodo size={18} className="text-accent-600 dark:text-accent-300" />
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Itens no backlog</h4>
                </div>
                <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Total: {backlogTasks.length}
                </div>
              </div>

              {backlogTasks.length === 0 ? (
                <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Nenhum item de backlog encontrado.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {backlogTasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onRequestFocusPhase('unassigned')}
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3 text-left hover:border-accent-300 dark:border-gray-700 dark:bg-gray-900/40"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 dark:text-white truncate">{t.title}</p>
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Prioridade: {t.priority} • Prazo:{' '}
                            {t.dueDate ? new Date(t.dueDate).toLocaleDateString('pt-BR') : 'Sem prazo'}
                          </p>
                        </div>
                        <StatusBadge status={t.status === 'completed' ? 'Concluido' : t.status === 'pending' ? 'Pendente' : t.status === 'blocked' ? 'Bloqueado' : 'Em andamento'} size="sm" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          </div>
        ),
      },
      {
        id: 'sprints',
        label: 'Sprints (MVP)',
        icon: CheckCircle2,
        content: (
          <div className="space-y-4">
            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-300" />
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Sprints baseadas em fases</h4>
                </div>
                <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Total fases: {workspace.phases.length}
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {sprintLikePhases.map((row) => (
                  <div
                    key={row.phase.id}
                    className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                          Sprint (MVP) • Fase {row.phase.phaseOrder}
                        </p>
                        <p className="mt-1 font-semibold text-gray-900 dark:text-white">{row.phase.name}</p>
                        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 space-y-1">
                          <p>Início: {row.startKey ? new Date(row.startKey).toLocaleDateString('pt-BR') : '—'}</p>
                          <p>Meta: {row.targetKey ? new Date(row.targetKey).toLocaleDateString('pt-BR') : '—'}</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <StatusBadge status={row.phase.status} size="sm" />
                        <button
                          type="button"
                          onClick={() => onRequestFocusPhase(row.phase.id)}
                          className="rounded-lg border border-gray-300 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-200 hover:border-accent-300 dark:hover:border-accent-500"
                        >
                          Focar fase
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {workspace.phases.length === 0 && (
                  <p className="text-sm text-gray-500 dark:text-gray-400">Sem fases cadastradas no workspace.</p>
                )}
              </div>
            </Card>
          </div>
        ),
      },
      {
        id: 'dev_fires',
        label: 'Dev Fires',
        icon: AlertTriangle,
        content: (
          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-red-600 dark:text-red-300" />
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Dev Fires (pendente de persistência)</h4>
            </div>
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
              Nesta etapa, o UI de Dev Fires será conectado ao backend em um próximo ciclo.
              Por enquanto, a plataforma já possui o mecanismo de histórico e status no workspace para apoiar o fluxo.
            </p>
          </Card>
        ),
      },
      {
        id: 'roadmap',
        label: 'Roadmap',
        icon: Layers3,
        content: (
          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="flex items-center gap-2">
              <Layers3 size={18} className="text-accent-600 dark:text-accent-300" />
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Roadmap (MVP)</h4>
            </div>
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
              O roadmap será derivado das fases e do progresso do workspace.
              (Persistência e categorização por produto/mês serão adicionadas depois.)
            </p>

            <div className="mt-4 space-y-2">
              {workspace.phases
                .slice()
                .sort((a, b) => a.phaseOrder - b.phaseOrder)
                .map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 px-4 py-3 dark:bg-gray-900/40 border border-gray-200/70 dark:border-gray-700/70">
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{p.phaseOrder}. {p.name}</p>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Meta: {p.targetDate ? new Date(p.targetDate).toLocaleDateString('pt-BR') : '—'}
                      </p>
                    </div>
                    <StatusBadge status={p.status} size="sm" />
                  </div>
                ))}
            </div>
          </Card>
        ),
      },
    ];

    return tabDefs;
  }, [backlogTasks, doneTasks.length, overdueTasks.length, onRequestFocusPhase, selectedWindow, sprintLikePhases, workspace.phases]);

  return (
    <div>
      <Tabs
        tabs={tabs.map((t) => ({
          id: t.id,
          label: t.label,
          icon: t.icon,
          content: t.content,
        }))}
        defaultTab="overview"
        className=""
      />
    </div>
  );
};

