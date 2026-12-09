import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, CalendarClock, CheckCircle2, RefreshCcw, Send, Target } from 'lucide-react';
import type { ExecutiveDailyReport } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../common/Card';
import { Button } from '../common/Button';

interface ExecutiveDailyReportPanelProps {
  organizationId: string;
}

const scoreTone = (score: number) => {
  if (score >= 75) return 'text-emerald-600 dark:text-emerald-300';
  if (score >= 55) return 'text-amber-600 dark:text-amber-300';
  return 'text-rose-600 dark:text-rose-300';
};

const statusStyle: Record<ExecutiveDailyReport['sections'][number]['status'], string> = {
  saudavel: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  atencao: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  critico: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
};

const indicatorStyle: Record<ExecutiveDailyReport['sections'][number]['indicators'][number]['tone'], string> = {
  neutral: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  warning: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  danger: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
};

export const ExecutiveDailyReportPanel: React.FC<ExecutiveDailyReportPanelProps> = ({ organizationId }) => {
  const { showError, showInfo } = useToast();
  const [report, setReport] = useState<ExecutiveDailyReport | null>(null);
  const [loading, setLoading] = useState(false);

  const loadReport = async () => {
    try {
      setLoading(true);
      setReport(await api.platform.getExecutiveDailyReport(organizationId));
    } catch (error) {
      console.error('Error loading executive daily report:', error);
      showError('Falha no relatório executivo', 'Não foi possível carregar o resumo diário.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReport();
  }, [organizationId]);

  const criticalSections = useMemo(
    () => report?.sections.filter((section) => section.status !== 'saudavel') || [],
    [report]
  );

  if (!report && loading) {
    return <div className="h-64 animate-pulse rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900" />;
  }

  if (!report) {
    return null;
  }

  return (
    <Card className="border border-gray-200/70 bg-white/95 dark:border-gray-700 dark:bg-gray-800/90">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-blue-100 p-3 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
              <CalendarClock size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">
                Relatório executivo diário
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Resumo operacional das {report.schedule}
              </h2>
            </div>
          </div>
          <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-300">
            Gerado em {new Date(report.generatedAt).toLocaleString('pt-BR')} para {report.recipients.join(', ')}.
          </p>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="rounded-2xl border border-gray-200 bg-gray-50 px-5 py-4 dark:border-gray-700 dark:bg-gray-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">Score geral</p>
            <p className={`text-4xl font-bold ${scoreTone(report.companyScore)}`}>
              {report.companyScore}
              <span className="text-lg text-gray-400">/100</span>
            </p>
          </div>
          <Button variant="secondary" onClick={() => void loadReport()} loading={loading}>
            <RefreshCcw size={16} />
            Atualizar
          </Button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {report.channels.map((channel) => (
          <span key={channel} className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold uppercase text-gray-700 dark:bg-gray-900 dark:text-gray-300">
            <Send size={12} />
            {channel}
          </span>
        ))}
        {criticalSections.length > 0 && (
          <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold uppercase text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
            <AlertTriangle size={12} />
            {criticalSections.length} setores com atenção
          </span>
        )}
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        {report.sections.map((section) => (
          <section key={section.sector} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/60">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">{section.sector}</h3>
                <p className="mt-1 text-sm leading-6 text-gray-600 dark:text-gray-300">{section.summary}</p>
              </div>
              <div className="text-right">
                <p className={`text-3xl font-bold ${scoreTone(section.score)}`}>{section.score}</p>
                <span className={`rounded-full px-2 py-1 text-[11px] font-semibold uppercase ${statusStyle[section.status]}`}>
                  {section.status}
                </span>
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {section.indicators.map((item) => (
                <div key={`${section.sector}-${item.label}`} className={`rounded-xl px-3 py-2 ${indicatorStyle[item.tone]}`}>
                  <p className="text-[11px] font-semibold uppercase tracking-wide opacity-80">{item.label}</p>
                  <p className="mt-1 text-xl font-bold">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
                  <AlertTriangle size={16} className="text-amber-500" />
                  Gargalos
                </div>
                <div className="space-y-2">
                  {(section.bottlenecks.length ? section.bottlenecks : ['Sem gargalos relevantes no momento.']).map((item) => (
                    <p key={item} className="rounded-lg bg-white px-3 py-2 text-sm text-gray-600 dark:bg-gray-950 dark:text-gray-300">
                      {item}
                    </p>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
                  <Target size={16} className="text-blue-500" />
                  Prioridades
                </div>
                <div className="space-y-2">
                  {section.priorities.map((item) => (
                    <p key={item} className="rounded-lg bg-white px-3 py-2 text-sm text-gray-600 dark:bg-gray-950 dark:text-gray-300">
                      {item}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <section className="rounded-2xl border border-rose-100 bg-rose-50 p-4 dark:border-rose-900/50 dark:bg-rose-950/20">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle size={18} className="text-rose-600 dark:text-rose-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Radar de riscos</h3>
          </div>
          <div className="space-y-2">
            {report.riskRadar.slice(0, 5).map((risk) => (
              <p key={`${risk.title}-${risk.description}`} className="rounded-xl bg-white px-3 py-2 text-sm text-gray-700 dark:bg-gray-950 dark:text-gray-300">
                <strong>{risk.ownerRole}:</strong> {risk.description}
              </p>
            ))}
            {report.riskRadar.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Sem riscos críticos detectados.</p>}
          </div>
        </section>

        <section className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
          <div className="mb-3 flex items-center gap-2">
            <BarChart3 size={18} className="text-emerald-600 dark:text-emerald-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Oportunidades</h3>
          </div>
          <div className="space-y-2">
            {report.opportunityRadar.slice(0, 5).map((opportunity) => (
              <p key={opportunity.title} className="rounded-xl bg-white px-3 py-2 text-sm text-gray-700 dark:bg-gray-950 dark:text-gray-300">
                <strong>{opportunity.title}:</strong> {opportunity.expectedImpact}
              </p>
            ))}
            {report.opportunityRadar.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Sem oportunidades automáticas pendentes.</p>}
          </div>
        </section>

        <section className="rounded-2xl border border-blue-100 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
          <div className="mb-3 flex items-center gap-2">
            <CheckCircle2 size={18} className="text-blue-600 dark:text-blue-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Plano de ação</h3>
          </div>
          <div className="space-y-2">
            {report.actionPlan.slice(0, 5).map((action) => (
              <p key={`${action.title}-${action.deadline}`} className="rounded-xl bg-white px-3 py-2 text-sm text-gray-700 dark:bg-gray-950 dark:text-gray-300">
                <strong>{action.deadline}:</strong> {action.title}
              </p>
            ))}
            {report.actionPlan.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Nenhuma ação automática gerada.</p>}
          </div>
        </section>
      </div>
    </Card>
  );
};
