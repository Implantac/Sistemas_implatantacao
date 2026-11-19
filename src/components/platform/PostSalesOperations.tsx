import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, Bug, CalendarClock, CreditCard, Headphones, RefreshCcw, ShieldAlert, TrendingUp, Users } from 'lucide-react';
import type { PostSalesOperationsSnapshot } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Tabs } from '../common/Tabs';
import { StatusBadge } from '../common/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export const PostSalesOperations: React.FC = () => (
  <PlatformGuard
    title="Pós-Vendas"
    description="Operações, sucesso e retenção conectados a suporte, financeiro e desenvolvimento."
  >
    {({ organizationId }) => <PostSalesOperationsContent organizationId={organizationId} />}
  </PlatformGuard>
);

const PostSalesOperationsContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError } = useToast();
  const [snapshot, setSnapshot] = useState<PostSalesOperationsSnapshot | null>(null);
  const [loading, setLoading] = useState(false);

  const loadSnapshot = async () => {
    try {
      setLoading(true);
      setSnapshot(await api.platform.getPostSalesOperations(organizationId));
    } catch (error) {
      console.error('Error loading post-sales operations:', error);
      showError('Falha ao carregar Pós-Vendas', 'Não foi possível carregar a central operacional.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSnapshot();
  }, [organizationId]);

  const summaryCards = useMemo(() => {
    if (!snapshot) return [];
    return [
      { label: 'Clientes monitorados', value: snapshot.summary.monitoredClients, icon: Users, tone: 'text-gray-900 dark:text-white' },
      { label: 'Risco financeiro', value: snapshot.summary.financialRiskClients, icon: ShieldAlert, tone: 'text-rose-700 dark:text-rose-300' },
      { label: 'SLA vencido', value: snapshot.summary.overdueSla, icon: AlertTriangle, tone: 'text-amber-700 dark:text-amber-300' },
      { label: 'Alertas de expansão', value: snapshot.summary.upsellAlerts, icon: TrendingUp, tone: 'text-emerald-700 dark:text-emerald-300' },
      { label: 'MRR monitorado', value: snapshot.canViewFinancial ? formatCurrency(snapshot.summary.mrr || 0) : 'Restrito', icon: CreditCard, tone: 'text-sky-700 dark:text-sky-300' },
    ];
  }, [snapshot]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-100 p-3 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <BarChart3 size={24} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                Pós-Vendas ERP
              </p>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Central de Operações de Pós-Vendas</h1>
            </div>
          </div>
          <p className="mt-3 max-w-3xl text-sm text-gray-600 dark:text-gray-300">
            Saúde, suporte, retenção, contrato e expansão conectados em uma visão operacional para software houses.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadSnapshot()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      {snapshot && (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {summaryCards.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.label} padding="sm" className="rounded-lg">
                  <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                    <Icon size={16} />
                    <p className="text-sm">{item.label}</p>
                  </div>
                  <p className={`mt-3 text-2xl font-bold ${item.tone}`}>{item.value}</p>
                </Card>
              );
            })}
          </div>

          <Tabs
            tabs={[
              {
                id: 'health',
                label: 'Painel de Saúde e Telemetria',
                icon: BarChart3,
                content: <HealthTab snapshot={snapshot} />,
              },
              {
                id: 'support',
                label: 'Fila Operacional',
                icon: Headphones,
                content: <SupportTab snapshot={snapshot} />,
              },
              {
                id: 'lifecycle',
                label: 'Ciclo de Vida e Expansão',
                icon: TrendingUp,
                content: <LifecycleTab snapshot={snapshot} />,
              },
              {
                id: 'modules',
                label: 'Módulos Críticos',
                icon: Bug,
                content: <ModuleHotspotsTab snapshot={snapshot} />,
              },
            ]}
          />
        </>
      )}
    </div>
  );
};

const HealthTab: React.FC<{ snapshot: PostSalesOperationsSnapshot }> = ({ snapshot }) => (
  <Card className="rounded-lg border border-gray-200 dark:border-gray-700">
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
        <thead>
          <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            <th className="px-4 py-3">Cliente</th>
            <th className="px-4 py-3">Segmento</th>
            <th className="px-4 py-3">Índice de Uso</th>
            <th className="px-4 py-3">Último Acesso</th>
            <th className="px-4 py-3">Churn / Financeiro</th>
            <th className="px-4 py-3">MRR</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {snapshot.healthClients.map((client) => (
            <tr key={client.clientId} className="text-gray-700 dark:text-gray-200">
              <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">{client.clientName}</td>
              <td className="px-4 py-3">{client.segment}</td>
              <td className="px-4 py-3">
                <div className="h-2 w-32 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                  <div className="h-full rounded-full bg-accent-500" style={{ width: `${client.usageIndex}%` }} />
                </div>
                <span className="mt-1 block text-xs">{client.usageIndex}%</span>
              </td>
              <td className="px-4 py-3">{client.lastAccessAt ? formatDateTime(client.lastAccessAt) : 'Sem telemetria'}</td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-2">
                  {client.churnAlerts.length ? client.churnAlerts.map((alert) => (
                    <span key={alert} className="rounded-full bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                      {alert}
                    </span>
                  )) : <span className="text-xs text-gray-500 dark:text-gray-400">Sem alerta</span>}
                </div>
              </td>
              <td className="px-4 py-3">{snapshot.canViewFinancial ? formatCurrency(client.mrr || 0) : 'Restrito'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </Card>
);

const SupportTab: React.FC<{ snapshot: PostSalesOperationsSnapshot }> = ({ snapshot }) => (
  <div className="grid gap-4">
    {snapshot.supportQueue.map((ticket) => (
      <Card key={ticket.id} padding="sm" className={`rounded-lg border ${ticket.highValue ? 'border-sky-300 bg-sky-50/70 dark:border-sky-900/50 dark:bg-sky-950/10' : 'border-gray-200 dark:border-gray-700'}`}>
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-gray-900 dark:text-white">{ticket.title}</h3>
              {ticket.highValue && (
                <span className="rounded-full bg-sky-100 px-2 py-1 text-xs font-semibold uppercase text-sky-800 dark:bg-sky-900/50 dark:text-sky-200">
                  B2B Enterprise
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              {ticket.clientName || 'Cliente'} • {ticket.productName || 'Produto'} • {ticket.segment || 'Segmento'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={ticket.status} size="sm" />
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
              SLA: {ticket.slaCountdown || 'sem prazo'}
            </span>
          </div>
        </div>
      </Card>
    ))}
    {snapshot.supportQueue.length === 0 && (
      <Card className="rounded-lg border border-dashed border-gray-300 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
        Nenhum chamado aberto no pós-vendas.
      </Card>
    )}
  </div>
);

const LifecycleTab: React.FC<{ snapshot: PostSalesOperationsSnapshot }> = ({ snapshot }) => (
  <div className="grid gap-4 lg:grid-cols-2">
    {snapshot.lifecycle.map((client) => (
      <Card key={client.clientId} className="rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">{client.clientName}</h3>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{client.segment}</p>
          </div>
          <StatusBadge status={client.recurrenceStatus} size="sm" />
        </div>
        <div className="mt-4 grid gap-3 text-sm text-gray-600 dark:text-gray-300 sm:grid-cols-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Auditorias</p>
            <p className="font-semibold text-gray-900 dark:text-white">{client.openAudits}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">QBRs</p>
            <p className="font-semibold text-gray-900 dark:text-white">{client.scheduledQbrs}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Renovação</p>
            <p className="font-semibold text-gray-900 dark:text-white">{client.renewalDate ? formatDateTime(`${client.renewalDate}T00:00:00`) : 'Sem data'}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {client.storageUsagePercent !== null && client.storageUsagePercent !== undefined && (
            <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
              Storage {client.storageUsagePercent}%
            </span>
          )}
          {client.userUsagePercent !== null && client.userUsagePercent !== undefined && (
            <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
              Usuários {client.userUsagePercent}%
            </span>
          )}
          {client.expansionAlerts.map((alert) => (
            <span key={alert} className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
              {alert}
            </span>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
          <CalendarClock size={16} />
          <span>{client.upsellActions} ação(ões) de expansão em aberto</span>
        </div>
      </Card>
    ))}
  </div>
);

const ModuleHotspotsTab: React.FC<{ snapshot: PostSalesOperationsSnapshot }> = ({ snapshot }) => (
  <Card className="rounded-lg border border-gray-200 dark:border-gray-700">
    <div className="mb-4 flex items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Telas e módulos que mais geram chamados</h2>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Ranking alimentado pelos tickets classificados como bug e pelos itens vinculados ao backlog do produto.
        </p>
      </div>
    </div>
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
        <thead>
          <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            <th className="px-4 py-3">Módulo/Tela</th>
            <th className="px-4 py-3">Chamados</th>
            <th className="px-4 py-3">Backlog</th>
            <th className="px-4 py-3">Clientes afetados</th>
            <th className="px-4 py-3">Sinais críticos</th>
            <th className="px-4 py-3">Último evento</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {snapshot.moduleHotspots.map((module) => (
            <tr key={module.moduleName} className="text-gray-700 dark:text-gray-200">
              <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">{module.moduleName}</td>
              <td className="px-4 py-3">{module.ticketCount}</td>
              <td className="px-4 py-3">{module.backlogCount}</td>
              <td className="px-4 py-3">{module.affectedClients}</td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${module.criticalSignals > 0 ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}>
                  {module.criticalSignals}
                </span>
              </td>
              <td className="px-4 py-3">{module.lastEventAt ? formatDateTime(module.lastEventAt) : 'Sem data'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {snapshot.moduleHotspots.length === 0 && (
      <div className="mt-4 rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
        Nenhum módulo com falha registrado nos chamados ou backlog.
      </div>
    )}
  </Card>
);
