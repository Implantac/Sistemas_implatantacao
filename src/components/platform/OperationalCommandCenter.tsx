import React from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  Gauge,
  Lightbulb,
  ShieldAlert,
  Target,
} from 'lucide-react';
import type { OperationalDashboardMetrics } from '../../types';
import { Card } from '../common/Card';

type OperationalIntelligence = NonNullable<OperationalDashboardMetrics['operationalIntelligence']>;

interface OperationalCommandCenterProps {
  intelligence?: OperationalIntelligence;
}

const statusStyles: Record<OperationalIntelligence['sectorScores'][number]['status'], string> = {
  saudavel: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  atencao: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  critico: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
};

const severityStyles: Record<OperationalIntelligence['riskRadar'][number]['severity'], string> = {
  low: 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200',
  medium: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200',
  high: 'border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-200',
  critical: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200',
};

const getScoreTone = (score: number) => {
  if (score >= 75) return 'text-emerald-600 dark:text-emerald-300';
  if (score >= 55) return 'text-amber-600 dark:text-amber-300';
  return 'text-rose-600 dark:text-rose-300';
};

export const OperationalCommandCenter: React.FC<OperationalCommandCenterProps> = ({ intelligence }) => {
  if (!intelligence) {
    return null;
  }

  return (
    <Card className="border border-slate-200 bg-white/95 dark:border-slate-800 dark:bg-slate-950/90">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
        <div className="max-w-3xl">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-slate-900 p-3 text-white dark:bg-accent-600">
              <BrainCircuit size={24} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-accent-700 dark:text-accent-300">
                Use AI Command Center
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Cerebro operacional da software house</h2>
            </div>
          </div>
          <p className="mt-4 text-sm leading-6 text-gray-600 dark:text-gray-300">
            {intelligence.executiveBriefing.summary} Relatorio executivo diario programado para {intelligence.executiveBriefing.schedule}.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <Gauge className={getScoreTone(intelligence.companyScore)} size={28} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Score geral</p>
              <p className={`text-4xl font-bold ${getScoreTone(intelligence.companyScore)}`}>
                {intelligence.companyScore}
                <span className="text-lg text-gray-400">/100</span>
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {intelligence.executiveBriefing.channels.map((channel) => (
              <span key={channel} className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase text-gray-600 dark:bg-slate-800 dark:text-gray-300">
                {channel}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-6">
        {intelligence.sectorScores.map((sector) => (
          <div key={sector.sector} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{sector.sector}</p>
                <p className={`mt-2 text-3xl font-bold ${getScoreTone(sector.score)}`}>{sector.score}</p>
              </div>
              <span className={`rounded-full px-2 py-1 text-[11px] font-semibold uppercase ${statusStyles[sector.status]}`}>
                {sector.status}
              </span>
            </div>
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{sector.signal}</p>
            <p className="mt-2 text-xs leading-5 text-gray-700 dark:text-gray-300">{sector.focus}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.1fr_0.9fr_1fr]">
        <section className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex items-center gap-2">
            <ShieldAlert className="text-rose-600 dark:text-rose-300" size={20} />
            <h3 className="font-semibold text-gray-900 dark:text-white">Radar de riscos</h3>
          </div>
          <div className="space-y-3">
            {intelligence.riskRadar.map((risk) => (
              <div key={risk.id} className={`rounded-xl border p-3 ${severityStyles[risk.severity]}`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold">{risk.title}</p>
                  <span className="shrink-0 rounded-full bg-white/70 px-2 py-1 text-[11px] font-semibold uppercase dark:bg-slate-950/60">
                    {risk.dueInHours}h
                  </span>
                </div>
                <p className="mt-2 text-sm leading-5">{risk.description}</p>
                <p className="mt-2 text-xs font-semibold uppercase opacity-80">{risk.ownerRole}</p>
              </div>
            ))}
            {intelligence.riskRadar.length === 0 && (
              <div className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                Nenhum risco critico detectado.
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex items-center gap-2">
            <Lightbulb className="text-amber-600 dark:text-amber-300" size={20} />
            <h3 className="font-semibold text-gray-900 dark:text-white">Radar de oportunidades</h3>
          </div>
          <div className="space-y-3">
            {intelligence.opportunityRadar.map((opportunity) => (
              <div key={opportunity.id} className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                <p className="font-semibold">{opportunity.title}</p>
                <p className="mt-2 text-sm leading-5">{opportunity.description}</p>
                <p className="mt-2 text-xs font-semibold uppercase opacity-80">{opportunity.expectedImpact}</p>
              </div>
            ))}
            {intelligence.opportunityRadar.length === 0 && (
              <div className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                Nenhuma oportunidade automatica pendente.
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex items-center gap-2">
            <Target className="text-blue-600 dark:text-blue-300" size={20} />
            <h3 className="font-semibold text-gray-900 dark:text-white">Plano de acao automatico</h3>
          </div>
          <div className="space-y-3">
            {intelligence.actionPlan.map((action) => (
              <div key={action.id} className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-slate-950">
                <div className="flex items-start gap-3">
                  {action.priority === 'critical' || action.priority === 'high' ? (
                    <AlertTriangle className="mt-0.5 shrink-0 text-rose-500" size={18} />
                  ) : (
                    <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-500" size={18} />
                  )}
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{action.title}</p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{action.impact}</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-1 font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                        <Clock3 size={12} /> {action.deadline}
                      </span>
                      <span className="rounded-full bg-blue-100 px-2 py-1 font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                        {action.ownerRole}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {intelligence.actionPlan.length === 0 && (
              <div className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                Nenhuma acao automatica gerada agora.
              </div>
            )}
          </div>
        </section>
      </div>
    </Card>
  );
};
