import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Beaker,
  Bug,
  CheckCircle2,
  Flame,
  GitBranch,
  KanbanSquare,
  LifeBuoy,
  PackageCheck,
  RefreshCcw,
  Rocket,
  ShieldCheck,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import type { ProductBacklogItem, SoftwareProduct, SupportTicket, User } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { ProductPlanningPanel } from './ProductPlanningPanel';
import { ProductQualityPanel } from './ProductQualityPanel';
import { DevFirePanel } from './DevFirePanel';

const backlogStatusLabel: Record<ProductBacklogItem['status'], string> = {
  backlog: 'Backlog',
  analysis: 'Análise',
  refinement: 'Refinamento',
  approved: 'Pronto para Sprint',
  sprint: 'Sprint',
  development: 'Em Desenvolvimento',
  qa: 'Code Review / QA',
  homologation: 'Homologação',
  production: 'Concluído',
  cancelled: 'Cancelado',
};

const kanbanColumns: Array<{
  status: ProductBacklogItem['status'];
  title: string;
  icon: LucideIcon;
}> = [
  { status: 'backlog', title: 'Backlog', icon: KanbanSquare },
  { status: 'analysis', title: 'Análise', icon: LifeBuoy },
  { status: 'refinement', title: 'Refinamento', icon: GitBranch },
  { status: 'approved', title: 'Pronto para Sprint', icon: PackageCheck },
  { status: 'development', title: 'Desenvolvimento', icon: Bug },
  { status: 'qa', title: 'Code Review / QA', icon: Beaker },
  { status: 'homologation', title: 'Homologação', icon: ShieldCheck },
  { status: 'production', title: 'Concluído', icon: CheckCircle2 },
];

const priorityTone = (item: ProductBacklogItem) => {
  if (item.itemType === 'bug' && item.impact >= 4 && item.urgency >= 4) {
    return 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-200';
  }

  if (item.priorityScore >= 70) {
    return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-200';
  }

  return 'border-gray-200 bg-white text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';
};

export const DevelopmentWorkspace: React.FC = () => (
  <PlatformGuard
    title="Central de Desenvolvimento"
    description="Backlog, sprint, QA, homologação, releases e Dev Fire em um fluxo operacional único."
  >
    {({ organizationId }) => <DevelopmentWorkspaceContent organizationId={organizationId} />}
  </PlatformGuard>
);

const DevelopmentWorkspaceContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const { user } = useAuth();
  const manager = user?.role === 'admin_saas' || user?.role === 'project_manager';
  const [products, setProducts] = useState<SoftwareProduct[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [updatingBacklogId, setUpdatingBacklogId] = useState<string | null>(null);

  const backlogItems = useMemo(
    () => products.flatMap((product) => product.backlogItems || []),
    [products]
  );

  const releases = useMemo(
    () => products.flatMap((product) => product.releases || []),
    [products]
  );

  const ticketById = useMemo(
    () => new Map(tickets.map((ticket) => [ticket.id, ticket])),
    [tickets]
  );

  const supportBacklogItems = useMemo(
    () =>
      backlogItems
        .filter((item) => item.origin === 'support' || Boolean(item.sourceTicketId))
        .sort((left, right) => {
          const statusWeight = (status: ProductBacklogItem['status']) => status === 'analysis' ? 0 : status === 'refinement' ? 1 : 2;
          return statusWeight(left.status) - statusWeight(right.status) || right.priorityScore - left.priorityScore;
        }),
    [backlogItems]
  );

  const summary = useMemo(() => {
    const activeBacklog = backlogItems.filter((item) => !['production', 'cancelled'].includes(item.status));
    const criticalBugs = activeBacklog.filter((item) => item.itemType === 'bug' && item.impact >= 4 && item.urgency >= 4);
    const inDelivery = activeBacklog.filter((item) => ['sprint', 'development', 'qa', 'homologation'].includes(item.status));
    const readyForSprint = activeBacklog.filter((item) => ['analysis', 'refinement', 'approved'].includes(item.status));
    const plannedReleases = releases.filter((release) => release.status !== 'released' && release.status !== 'cancelled');

    return {
      activeBacklog: activeBacklog.length,
      criticalBugs: criticalBugs.length,
      inDelivery: inDelivery.length,
      readyForSprint: readyForSprint.length,
      plannedReleases: plannedReleases.length,
      supportRequests: supportBacklogItems.filter((item) => !['production', 'cancelled'].includes(item.status)).length,
    };
  }, [backlogItems, releases, supportBacklogItems]);

  const loadWorkspace = async () => {
    try {
      setLoading(true);
      const [loadedProducts, loadedTickets, loadedUsers] = await Promise.all([
        api.platform.getProducts(organizationId),
        manager ? api.platform.getSupportTickets(organizationId, { status: 'all', priority: 'all' }) : Promise.resolve([]),
        manager ? api.users.getAll() : Promise.resolve([]),
      ]);
      setProducts(loadedProducts);
      setTickets(loadedTickets);
      setUsers(loadedUsers);
    } catch (error) {
      console.error('Error loading development workspace:', error);
      showError('Falha no desenvolvimento', 'Não foi possível carregar backlog, chamados e equipe.');
    } finally {
      setLoading(false);
    }
  };

  const replaceBacklogItem = (updated: ProductBacklogItem) => {
    setProducts((previous) =>
      previous.map((product) => ({
        ...product,
        backlogItems: product.backlogItems?.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
      }))
    );
  };

  const updateBacklogStatus = async (item: ProductBacklogItem, status: ProductBacklogItem['status']) => {
    try {
      setUpdatingBacklogId(item.id);
      const updated = await api.platform.updateProductBacklogItem(item.id, { status });
      replaceBacklogItem(updated);
      showSuccess('Backlog atualizado', `${item.title} movido para ${backlogStatusLabel[status]}.`);
    } catch (error) {
      console.error('Error updating backlog item:', error);
      showError('Falha no backlog', 'Não foi possível atualizar o status da solicitação.');
    } finally {
      setUpdatingBacklogId(null);
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, [organizationId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-sky-100 p-3 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">
              <Rocket size={24} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">
                Software House OS
              </p>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Central de Desenvolvimento</h1>
            </div>
          </div>
          <p className="mt-3 max-w-3xl text-sm text-gray-600 dark:text-gray-300">
            Conecta suporte, backlog, sprint, QA, homologação e release sem criar uma arquitetura paralela.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadWorkspace()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Backlog ativo', value: summary.activeBacklog, icon: KanbanSquare, tone: 'text-gray-900 dark:text-white' },
          { label: 'Prontos p/ sprint', value: summary.readyForSprint, icon: GitBranch, tone: 'text-sky-700 dark:text-sky-300' },
          { label: 'Em entrega', value: summary.inDelivery, icon: Timer, tone: 'text-indigo-700 dark:text-indigo-300' },
          { label: 'Bugs críticos', value: summary.criticalBugs, icon: AlertTriangle, tone: 'text-rose-700 dark:text-rose-300' },
          { label: 'Origem suporte', value: summary.supportRequests, icon: LifeBuoy, tone: 'text-cyan-700 dark:text-cyan-300' },
          { label: 'Releases planejadas', value: manager ? summary.plannedReleases : '—', icon: Rocket, tone: 'text-emerald-700 dark:text-emerald-300' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} padding="sm" className="rounded-lg">
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                <Icon size={16} />
                <p className="text-sm">{item.label}</p>
              </div>
              <p className={`mt-3 text-3xl font-bold ${item.tone}`}>{item.value}</p>
            </Card>
          );
        })}
      </div>

      <Card className="rounded-lg border border-cyan-200 bg-cyan-50/70 dark:border-cyan-900/50 dark:bg-cyan-950/10">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <LifeBuoy size={20} className="text-cyan-700 dark:text-cyan-300" />
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Demandas recebidas do Suporte</h2>
              <p className="mt-1 text-sm text-gray-700 dark:text-gray-200">
                Chamados e solicitações que a triagem encaminhou para análise de produto/desenvolvimento.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase text-cyan-800 dark:bg-gray-900 dark:text-cyan-200">
            {supportBacklogItems.length} item(ns)
          </span>
        </div>
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          {supportBacklogItems.slice(0, 6).map((item) => {
            const sourceTicket = item.sourceTicketId ? ticketById.get(item.sourceTicketId) : null;
            return (
              <article key={item.id} className="rounded-lg border border-cyan-100 bg-white p-4 dark:border-cyan-900/50 dark:bg-gray-900/80">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-semibold text-gray-900 dark:text-white">{item.title}</p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {item.productName || 'Produto'} • {item.clientName || sourceTicket?.clientName || 'Cliente não informado'}
                    </p>
                  </div>
                  <span className="rounded-full bg-cyan-100 px-2 py-1 text-[11px] font-semibold uppercase text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-200">
                    {backlogStatusLabel[item.status]}
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-gray-600 dark:text-gray-300">
                  {sourceTicket?.description || item.description || 'Sem descrição complementar.'}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold uppercase text-gray-500 dark:text-gray-400">
                  <span>Score {item.priorityScore}</span>
                  <span>{item.itemType}</span>
                  {item.sourceTicketId && <span>Chamado vinculado</span>}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {item.status === 'analysis' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void updateBacklogStatus(item, 'refinement')}
                      loading={updatingBacklogId === item.id}
                    >
                      Refinar
                    </Button>
                  )}
                  {item.status === 'refinement' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void updateBacklogStatus(item, 'approved')}
                      loading={updatingBacklogId === item.id}
                    >
                      Pronto para sprint
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
          {supportBacklogItems.length === 0 && (
            <p className="rounded-lg border border-dashed border-cyan-200 p-4 text-sm text-gray-600 dark:border-cyan-900/50 dark:text-gray-300">
              Nenhuma demanda de suporte visível no backlog.
            </p>
          )}
        </div>
      </Card>

      <Card className="rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <KanbanSquare size={20} className="text-sky-700 dark:text-sky-300" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Kanban dos itens visíveis</h2>
        </div>
        <div className="mt-4 grid gap-3 xl:grid-cols-8">
          {kanbanColumns.map((column) => {
            const Icon = column.icon;
            const items = backlogItems
              .filter((item) => item.status === column.status)
              .sort((left, right) => right.priorityScore - left.priorityScore)
              .slice(0, 4);

            return (
              <section key={column.status} className="min-h-48 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-950/50">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Icon size={15} className="shrink-0 text-gray-500 dark:text-gray-400" />
                    <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-white">{column.title}</h3>
                  </div>
                  <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold text-gray-600 dark:bg-gray-900 dark:text-gray-300">
                    {backlogItems.filter((item) => item.status === column.status).length}
                  </span>
                </div>
                <div className="mt-3 space-y-2">
                  {items.map((item) => (
                    <article key={item.id} className={`rounded-lg border p-3 ${priorityTone(item)}`}>
                      <p className="line-clamp-2 text-sm font-semibold">{item.title}</p>
                      <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold uppercase">
                        <span>{item.productName || 'Produto'}</span>
                        <span>{item.itemType}</span>
                        {(item.origin === 'support' || item.sourceTicketId) && <span>Suporte</span>}
                      </div>
                      <p className="mt-2 text-xs opacity-80">
                        Score {item.priorityScore} · Impacto {item.impact} · Urgência {item.urgency}
                      </p>
                      {item.status === 'analysis' && (
                        <div className="mt-3">
                          <Button
                            size="sm"
                            variant="secondary"
                            className="w-full"
                            onClick={() => void updateBacklogStatus(item, 'refinement')}
                            loading={updatingBacklogId === item.id}
                          >
                            Refinar
                          </Button>
                        </div>
                      )}
                    </article>
                  ))}
                  {items.length === 0 && (
                    <p className="rounded-lg border border-dashed border-gray-300 p-3 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                      Sem itens em {backlogStatusLabel[column.status].toLowerCase()}.
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </Card>

      {manager && <><ProductPlanningPanel organizationId={organizationId} products={products} selectedProductId={products[0]?.id} onChanged={loadWorkspace} />
      <ProductQualityPanel organizationId={organizationId} onChanged={loadWorkspace} />
      <DevFirePanel organizationId={organizationId} tickets={tickets} users={users} onChanged={loadWorkspace} /></>}
      {!manager && <p className="text-sm text-gray-600 dark:text-gray-300">A visão mostra apenas itens associados aos seus projetos. Releases e painéis consolidados de planejamento, qualidade e Dev Fire não estão disponíveis nesta tela.</p>}

      <Card className="rounded-lg border border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/10">
        <div className="flex items-center gap-2">
          <Flame size={18} className="text-emerald-700 dark:text-emerald-300" />
          <h2 className="font-semibold text-gray-900 dark:text-white">Fluxo integrado</h2>
        </div>
        <p className="mt-3 text-sm text-gray-700 dark:text-gray-200">
          Cliente &gt; Suporte &gt; Backlog &gt; Sprint &gt; Desenvolvimento &gt; QA &gt; Homologação &gt; Release &gt; Cliente.
        </p>
      </Card>
    </div>
  );
};
