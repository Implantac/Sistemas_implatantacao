import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Gauge,
  Layers3,
  Rocket,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { implementationSaaSApi } from './api';
import type { CriticalImplementation, ImplementationSaaSOverview, PlanCode } from './types';

const planStyles: Record<PlanCode, string> = {
  basic: 'bg-slate-900 text-white',
  professional: 'bg-emerald-600 text-white',
  enterprise: 'bg-amber-400 text-slate-950',
};

const statusStyles: Record<CriticalImplementation['status'], string> = {
  planned: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  in_progress: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-200',
  delayed: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-200',
  blocked: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-200',
  completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200',
};

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

const getScoreTone = (value: number, inverted = false) => {
  const normalized = inverted ? 100 - value : value;

  if (normalized >= 85) return 'from-emerald-500 to-emerald-600';
  if (normalized >= 65) return 'from-amber-400 to-orange-500';
  return 'from-rose-500 to-rose-600';
};

const panelToneStyles = {
  sky: {
    icon: 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
    subtitle: 'text-sky-500',
  },
  cyan: {
    icon: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300',
    subtitle: 'text-cyan-500',
  },
  violet: {
    icon: 'bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
    subtitle: 'text-violet-500',
  },
  emerald: {
    icon: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
    subtitle: 'text-emerald-500',
  },
  amber: {
    icon: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
    subtitle: 'text-amber-500',
  },
} as const;

export const ImplementationSaaSHub: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const [overview, setOverview] = useState<ImplementationSaaSOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        setOverview(null);
        const data = await implementationSaaSApi.getOverview(organizationId);
        if (!cancelled) {
          setOverview(data);
        }
      } catch {
        if (!cancelled) setError('Indicadores avançados de implantação indisponíveis. Os dados demonstrativos não são exibidos.');
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [organizationId]);

  const bottleneckProject = useMemo(
    () => overview?.criticalImplementations.slice().sort((left, right) => right.riskScore - left.riskScore)[0] ?? null,
    [overview]
  );

  if (loading) {
    return <div className="h-80 animate-pulse rounded-[28px] border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900" />;
  }
  if (error || !overview) {
    return <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">{error || 'Indicadores indisponíveis.'}</div>;
  }

  return (
    <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_22px_70px_-35px_rgba(15,23,42,0.45)] dark:border-slate-800 dark:bg-slate-950">
      <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.18),_transparent_30%),linear-gradient(135deg,_#0f172a_0%,_#111827_45%,_#1f2937_100%)] px-6 py-6 text-white">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] ${planStyles[overview.tenant.planCode]}`}>
                Plano {overview.tenant.planCode}
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-slate-100">
                Tenant {overview.tenant.name}
              </span>
            </div>
            <div>
              <h2 className="text-3xl font-semibold tracking-tight">Hub SaaS de Implantacao</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-200">
                Operacao guiada por score, gates obrigatorios e bloqueio preventivo para reduzir falhas humanas no ciclo de implantacao.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
              <p className="text-xs uppercase tracking-[0.22em] text-slate-300">Uso do plano</p>
              <p className="mt-3 text-2xl font-semibold">{overview.tenant.usedImplementations}/{overview.tenant.maxImplementations}</p>
              <p className="text-xs text-slate-300">implantacoes em operacao</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
              <p className="text-xs uppercase tracking-[0.22em] text-slate-300">Capacidade de equipe</p>
              <p className="mt-3 text-2xl font-semibold">{overview.tenant.usedUsers}/{overview.tenant.maxUsers}</p>
              <p className="text-xs text-slate-300">usuarios licenciados</p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6 p-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {overview.scorecards.map((score) => (
            <article key={score.label} className="rounded-3xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/80">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{score.label}</p>
                  <p className="mt-3 text-4xl font-semibold text-slate-950 dark:text-white">{score.value}</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.22em] text-slate-400">{score.targetLabel}</p>
                </div>
                <div className={`rounded-2xl bg-gradient-to-br p-3 text-white ${getScoreTone(score.value, score.label !== 'Qualidade da entrega' && score.label !== 'Progresso medio')}`}>
                  <Gauge size={22} />
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-600 dark:text-emerald-300">Wizard operacional</p>
                <h3 className="mt-2 text-xl font-semibold text-slate-950 dark:text-white">Gates de fase com bloqueio real</h3>
              </div>
              <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                <CheckCircle2 size={20} />
              </div>
            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-2 2xl:grid-cols-4">
              {overview.phaseGates.map((phase) => {
                const completionPercent = phase.totalChecklists > 0 ? Math.round((phase.completedChecklists / phase.totalChecklists) * 100) : 0;

                return (
                  <div key={phase.code} className="rounded-3xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{phase.label}</p>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-cyan-500 to-blue-500" style={{ width: `${completionPercent}%` }} />
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Checklist</p>
                        <p className="font-semibold text-slate-900 dark:text-white">{phase.completedChecklists}/{phase.totalChecklists}</p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Bloqueios</p>
                        <p className="font-semibold text-slate-900 dark:text-white">{phase.blockedProjects}</p>
                      </div>
                    </div>
                    <div className="mt-4 inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {phase.readyProjects} prontos para avancar
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-rose-100 p-3 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                <AlertTriangle size={20} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-rose-500">Gargalo atual</p>
                <h3 className="text-lg font-semibold text-slate-950 dark:text-white">{bottleneckProject?.implementationName ?? 'Sem gargalos relevantes'}</h3>
              </div>
            </div>
            {bottleneckProject ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-950">
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{bottleneckProject.companyName}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[bottleneckProject.status]}`}>{bottleneckProject.status.replace('_', ' ')}</span>
                    <span className="text-sm text-slate-600 dark:text-slate-300">{bottleneckProject.currentPhase}</span>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-slate-700 dark:text-slate-300">{bottleneckProject.blockingReason || 'Projeto requer atencao executiva imediata.'}</p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <ScoreMini label="Risco" value={bottleneckProject.riskScore} />
                  <ScoreMini label="Atraso" value={bottleneckProject.delayDays} suffix="d" />
                  <ScoreMini label="Qualidade" value={bottleneckProject.qualityScore} />
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="grid gap-5 2xl:grid-cols-[1.4fr_1fr_1fr]">
          <Panel icon={<ShieldCheck size={20} />} tone="sky" title="Implantacoes que exigem acao" subtitle="Risco e prontidao">
            <div className="space-y-3">
              {overview.criticalImplementations.map((implementation) => (
                <div key={implementation.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Building2 size={16} className="text-slate-400" />
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{implementation.companyName}</p>
                      </div>
                      <h4 className="mt-2 text-lg font-semibold text-slate-950 dark:text-white">{implementation.implementationName}</h4>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[implementation.status]}`}>{implementation.status.replace('_', ' ')}</span>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-4 text-sm">
                    <InfoCell label="Fase" value={implementation.currentPhase} />
                    <InfoCell label="Progresso" value={`${implementation.progressPercent}%`} />
                    <InfoCell label="Risco" value={`${implementation.riskScore}`} />
                    <InfoCell label="Qualidade" value={`${implementation.qualityScore}`} />
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <div className="space-y-5">
            <Panel icon={<CalendarDays size={20} />} tone="cyan" title="Proximas janelas" subtitle="Agenda critica">
              <div className="space-y-3">
                {overview.schedule.map((item) => (
                  <div key={item.id} className="rounded-3xl bg-slate-50 px-4 py-3 dark:bg-slate-900">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{item.companyName} - {item.phase}</p>
                    <p className="mt-2 text-xs uppercase tracking-[0.22em] text-slate-400">{formatDateTime(item.scheduledAt)}</p>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel icon={<ClipboardList size={20} />} tone="violet" title="Itens obrigatorios" subtitle="Checklist em risco">
              <div className="space-y-3">
                {overview.checklistHotspots.map((spot) => (
                  <div key={spot.implementationId} className="rounded-3xl bg-slate-50 px-4 py-4 dark:bg-slate-900">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{spot.implementationName}</p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{spot.phase} - {spot.ownerName}</p>
                    <div className="mt-3 flex items-center gap-2 text-sm text-rose-600 dark:text-rose-300">
                      <AlertTriangle size={16} />
                      <span>{spot.pendingRequiredItems} pendencias e {spot.missingEvidenceItems} evidencias faltando</span>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>

          <div className="space-y-5">
            <Panel icon={<Sparkles size={20} />} tone="emerald" title="Padronizacao comercial" subtitle="Templates por segmento">
              <div className="space-y-3">
                {overview.templates.map((template) => (
                  <div key={template.key} className="rounded-3xl bg-slate-50 px-4 py-4 dark:bg-slate-900">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{template.name}</p>
                        <p className="mt-1 text-sm capitalize text-slate-500 dark:text-slate-400">{template.segment}</p>
                      </div>
                      <Layers3 size={18} className="text-emerald-500" />
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                      <InfoCell label="Ativos" value={`${template.activeImplementations}`} />
                      <InfoCell label="Duracao" value={`${template.averageDurationDays}d`} />
                      <InfoCell label="Tarefas" value={`${template.requiredTasks}`} />
                    </div>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel icon={<Rocket size={20} />} tone="amber" title="Ultimas acoes" subtitle="Auditoria e rastreio">
              <div className="space-y-3">
                {overview.auditTrail.map((entry) => (
                  <div key={entry.id} className="rounded-3xl bg-slate-50 px-4 py-4 dark:bg-slate-900">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{entry.actorName}</p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{entry.action} em {entry.entity}</p>
                    <p className="mt-3 text-xs uppercase tracking-[0.22em] text-slate-400">{formatDateTime(entry.occurredAt)}</p>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </section>
  );
};

const Panel: React.FC<{ icon: React.ReactNode; tone: keyof typeof panelToneStyles; title: string; subtitle: string; children: React.ReactNode }> = ({
  icon,
  tone,
  title,
  subtitle,
  children,
}) => {
  const toneClasses = panelToneStyles[tone];

  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center gap-3">
        <div className={`rounded-2xl p-3 ${toneClasses.icon}`}>{icon}</div>
        <div>
          <p className={`text-xs font-semibold uppercase tracking-[0.24em] ${toneClasses.subtitle}`}>{subtitle}</p>
          <h3 className="text-lg font-semibold text-slate-950 dark:text-white">{title}</h3>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </div>
  );
};

const InfoCell: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</p>
    <p className="mt-1 font-semibold text-slate-900 dark:text-white">{value}</p>
  </div>
);

const ScoreMini: React.FC<{ label: string; value: number; suffix?: string }> = ({ label, value, suffix = '' }) => (
  <div className="rounded-2xl bg-white px-3 py-3 dark:bg-slate-950">
    <p className="text-xs uppercase tracking-[0.22em] text-slate-400">{label}</p>
    <p className="mt-2 text-2xl font-semibold text-slate-950 dark:text-white">{value}{suffix}</p>
  </div>
);
