import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileCheck2, RefreshCcw, ShieldCheck } from 'lucide-react';
import type { DocumentGovernanceSnapshot } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../common/Card';
import { Button } from '../common/Button';

interface DocumentGovernancePanelProps {
  organizationId: string;
}

const severityStyle = {
  low: 'bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300',
  medium: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
  high: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  critical: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
};

const coverageTone = (coverage: number) => {
  if (coverage >= 90) return 'text-emerald-600 dark:text-emerald-300';
  if (coverage >= 70) return 'text-amber-600 dark:text-amber-300';
  return 'text-rose-600 dark:text-rose-300';
};

export const DocumentGovernancePanel: React.FC<DocumentGovernancePanelProps> = ({ organizationId }) => {
  const { showError } = useToast();
  const [snapshot, setSnapshot] = useState<DocumentGovernanceSnapshot | null>(null);
  const [loading, setLoading] = useState(false);

  const loadSnapshot = async () => {
    try {
      setLoading(true);
      setSnapshot(await api.platform.getDocumentGovernance(organizationId));
    } catch (error) {
      console.error('Error loading document governance:', error);
      showError('Falha na governança documental', 'Não foi possível carregar o radar de contratos e aceites.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSnapshot();
  }, [organizationId]);

  const criticalProjects = useMemo(
    () => snapshot?.projects.filter((project) => project.coveragePercent < 80).slice(0, 6) || [],
    [snapshot]
  );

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
            <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <ShieldCheck size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                Governança documental
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Contratos, escopo, atas, homologação e aceite</h2>
            </div>
          </div>
          <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-300">
            Matriz de cobertura por projeto ativo, com aprovações internas e aprovações do cliente.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadSnapshot()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Projetos ativos', value: snapshot.summary.activeProjects },
          { label: 'Cobertura', value: `${snapshot.summary.coveragePercent}%` },
          { label: 'Itens exigidos', value: snapshot.summary.totalRequiredItems },
          { label: 'Completos', value: snapshot.summary.completedItems },
          { label: 'Pendências', value: snapshot.summary.pendingItems },
          { label: 'Aprovações', value: snapshot.summary.pendingApprovals + snapshot.summary.pendingClientApprovals },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/70">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{item.label}</p>
            <p className={`mt-3 text-2xl font-bold ${item.label === 'Cobertura' ? coverageTone(snapshot.summary.coveragePercent) : 'text-gray-900 dark:text-white'}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/70">
          <div className="mb-3 flex items-center gap-2">
            <FileCheck2 size={18} className="text-emerald-600 dark:text-emerald-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Matriz obrigatória</h3>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {snapshot.requiredCategories.map((category) => (
              <div key={category.key} className="rounded-xl bg-white px-3 py-2 dark:bg-gray-950">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{category.label}</p>
                <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">{category.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-amber-100 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle size={18} className="text-amber-600 dark:text-amber-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Radar de risco</h3>
          </div>
          <div className="space-y-2">
            {snapshot.riskRadar.slice(0, 5).map((risk) => (
              <div key={`${risk.projectId}-${risk.title}`} className="rounded-xl bg-white px-3 py-2 dark:bg-gray-950">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm text-gray-700 dark:text-gray-300">{risk.description}</p>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold uppercase ${severityStyle[risk.severity]}`}>
                    {risk.severity}
                  </span>
                </div>
              </div>
            ))}
            {snapshot.riskRadar.length === 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">Sem risco documental nos projetos ativos.</p>
            )}
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/70">
        <div className="mb-3 flex items-center gap-2">
          <CheckCircle2 size={18} className="text-blue-600 dark:text-blue-300" />
          <h3 className="font-semibold text-gray-900 dark:text-white">Projetos com pendências</h3>
        </div>
        <div className="grid gap-3 xl:grid-cols-2">
          {criticalProjects.map((project) => (
            <div key={project.projectId} className="rounded-xl bg-white p-3 dark:bg-gray-950">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{project.projectName}</p>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{project.clientName || 'Cliente não informado'}</p>
                </div>
                <p className={`text-2xl font-bold ${coverageTone(project.coveragePercent)}`}>{project.coveragePercent}%</p>
              </div>
              <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
                Falta: {project.missingCategories.join(', ') || 'apenas aprovações pendentes'}.
              </p>
            </div>
          ))}
          {criticalProjects.length === 0 && (
            <p className="text-sm text-gray-600 dark:text-gray-300">Todos os projetos ativos estão com cobertura documental adequada.</p>
          )}
        </div>
      </section>
    </Card>
  );
};
