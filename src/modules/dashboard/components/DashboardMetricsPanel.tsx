import React from 'react';
import { Loader2, TrendingUp, AlertTriangle, Users, CalendarDays } from 'lucide-react';
import { useDashboardMetrics } from '../hooks/useDashboardMetrics';
import type { TenantAccessSnapshot, UserOrganization } from '../../../types';

export function DashboardMetricsPanel(props: {
  tenantAccess: TenantAccessSnapshot | null | undefined;
  activeOrganization?: UserOrganization | null | undefined;
}) {
  const { data, isLoading, error } = useDashboardMetrics({
    tenantAccess: props.tenantAccess,
    activeOrganization: props.activeOrganization,
  });

  if (isLoading) {
    return (
      <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 flex items-center justify-center">
        <Loader2 className="animate-spin" />
        <span className="ml-2 text-sm text-gray-600 dark:text-gray-300">Carregando métricas...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 dark:border-red-900/50 p-4">
        <div className="flex items-start">
          <AlertTriangle className="text-red-600 dark:text-red-400 mt-0.5" />
          <div className="ml-3">
            <h3 className="font-semibold text-red-700 dark:text-red-300">Falha ao carregar métricas</h3>
            <p className="text-sm text-red-600 dark:text-red-200">{error.message}</p>
          </div>
        </div>
      </div>
    );
  }

  const m = data;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard
        icon={<TrendingUp className="w-4 h-4" />}
        title="Implantações ativas"
        value={m?.activeProjects ?? 0}
        subtitle="Em andamento"
      />
      <StatCard
        icon={<AlertTriangle className="w-4 h-4" />}
        title="Implantações atrasadas"
        value={m?.delayedProjects ?? 0}
        subtitle="Necessitam atenção"
      />
      <StatCard
        icon={<Users className="w-4 h-4" />}
        title="Consultores ativos"
        value={m?.activeConsultants ?? 0}
        subtitle="Capacidade operando"
      />
      <StatCard
        icon={<CalendarDays className="w-4 h-4" />}
        title="Treinamentos agendados"
        value={m?.scheduledTrainings ?? 0}
        subtitle="Próximos eventos"
      />
    </div>
  );
}

function StatCard(props: {
  icon: React.ReactNode;
  title: string;
  value: number;
  subtitle?: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 bg-white dark:bg-gray-950">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-sm text-gray-500 dark:text-gray-400">{props.title}</div>
          <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">{props.value}</div>
        </div>
        <div className="p-2 rounded-lg bg-gray-100 dark:bg-gray-900 text-gray-700 dark:text-gray-200">
          {props.icon}
        </div>
      </div>
      {props.subtitle ? <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">{props.subtitle}</div> : null}
    </div>
  );
}

