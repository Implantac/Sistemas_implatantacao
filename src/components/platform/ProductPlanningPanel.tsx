import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Gauge, GitPullRequest, ListChecks, Map, Plus, RefreshCcw, Target, TrendingUp } from 'lucide-react';
import type { ProductBacklogItem, ProductPlanningSnapshot, ProductRoadmapItem, ProductSprint, SoftwareProduct } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';

interface ProductPlanningPanelProps {
  organizationId: string;
  products: SoftwareProduct[];
  selectedProductId?: string;
  onChanged: () => Promise<void> | void;
}

const today = () => new Date().toISOString().slice(0, 10);

const addDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const sprintStatusLabel: Record<ProductSprint['status'], string> = {
  planned: 'Planejada',
  active: 'Ativa',
  completed: 'Concluída',
  cancelled: 'Cancelada',
};

const sprintItemStatusLabel: Record<ProductSprint['items'][number]['status'], string> = {
  planned: 'Planejado',
  in_progress: 'Em execução',
  done: 'Concluído',
  removed: 'Removido',
};

const roadmapHorizonLabel: Record<ProductRoadmapItem['horizon'], string> = {
  quarterly: 'Trimestral',
  semiannual: 'Semestral',
  annual: 'Anual',
};

const roadmapPriorityLabel: Record<ProductRoadmapItem['priority'], string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
  critical: 'Crítica',
};

const emptySprintForm = {
  productId: '',
  name: '',
  goal: '',
  startDate: today(),
  endDate: addDays(14),
  capacityHours: 80,
  status: 'planned' as ProductSprint['status'],
};

const emptySprintItemForm = {
  sprintId: '',
  backlogItemId: '',
  estimatePoints: 1,
};

const emptyRoadmapForm = {
  productId: '',
  title: '',
  description: '',
  horizon: 'quarterly' as ProductRoadmapItem['horizon'],
  quarter: 'Q1',
  year: new Date().getFullYear(),
  priority: 'medium' as ProductRoadmapItem['priority'],
};

export const ProductPlanningPanel: React.FC<ProductPlanningPanelProps> = ({
  organizationId,
  products,
  selectedProductId,
  onChanged,
}) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<ProductPlanningSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sprintForm, setSprintForm] = useState(emptySprintForm);
  const [sprintItemForm, setSprintItemForm] = useState(emptySprintItemForm);
  const [roadmapForm, setRoadmapForm] = useState(emptyRoadmapForm);

  const productOptions = useMemo(
    () => products.map((product) => ({ value: product.id, label: product.name })),
    [products]
  );

  const sprintOptions = useMemo(
    () => (snapshot?.sprints || [])
      .filter((sprint) => ['planned', 'active'].includes(sprint.status))
      .map((sprint) => ({ value: sprint.id, label: `${sprint.productName || 'Produto'} · ${sprint.name}` })),
    [snapshot]
  );

  const backlogOptions = useMemo(
    () => (snapshot?.backlogReady || []).map((item) => ({
      value: item.id,
      label: `${item.productName || 'Produto'} · ${item.title}`,
    })),
    [snapshot]
  );

  const loadSnapshot = async () => {
    try {
      setLoading(true);
      setSnapshot(await api.platform.getProductPlanning(organizationId));
    } catch (error) {
      console.error('Error loading product planning:', error);
      showError('Falha no planejamento', 'Não foi possível carregar sprints e roadmap.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSnapshot();
  }, [organizationId]);

  useEffect(() => {
    const productId = selectedProductId || products[0]?.id || '';
    if (!productId) return;
    setSprintForm((current) => ({ ...current, productId: current.productId || productId }));
    setRoadmapForm((current) => ({ ...current, productId: current.productId || productId }));
  }, [products, selectedProductId]);

  useEffect(() => {
    if (!sprintItemForm.sprintId && sprintOptions[0]) {
      setSprintItemForm((current) => ({ ...current, sprintId: sprintOptions[0].value }));
    }
  }, [sprintOptions, sprintItemForm.sprintId]);

  const handleCreateSprint = async () => {
    const productId = sprintForm.productId || selectedProductId || products[0]?.id;
    if (!productId || !sprintForm.name.trim()) {
      showError('Sprint incompleta', 'Selecione o produto e informe o nome da sprint.');
      return;
    }

    try {
      setSaving(true);
      await api.platform.createProductSprint(productId, {
        name: sprintForm.name.trim(),
        goal: sprintForm.goal.trim() || undefined,
        startDate: sprintForm.startDate,
        endDate: sprintForm.endDate,
        capacityHours: Number(sprintForm.capacityHours) || 0,
        status: sprintForm.status,
      });
      setSprintForm({ ...emptySprintForm, productId });
      await loadSnapshot();
      showSuccess('Sprint criada', 'Capacidade e período foram registrados.');
    } catch (error) {
      console.error('Error creating sprint:', error);
      showError('Falha ao criar sprint', 'Não foi possível registrar a sprint.');
    } finally {
      setSaving(false);
    }
  };

  const handleSprintStatus = async (sprint: ProductSprint, status: ProductSprint['status']) => {
    try {
      setSaving(true);
      await api.platform.updateProductSprint(sprint.id, {
        status,
        velocityPoints: status === 'completed'
          ? sprint.items.filter((item) => item.status === 'done').reduce((total, item) => total + Number(item.estimatePoints || 0), 0)
          : sprint.velocityPoints,
      });
      await loadSnapshot();
      showSuccess('Sprint atualizada', `${sprint.name}: ${sprintStatusLabel[status]}.`);
    } catch (error) {
      console.error('Error updating sprint:', error);
      showError('Falha na sprint', 'Não foi possível atualizar a sprint.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSprintItem = async () => {
    if (!sprintItemForm.sprintId || !sprintItemForm.backlogItemId) {
      showError('Item incompleto', 'Selecione a sprint e o item de backlog.');
      return;
    }

    try {
      setSaving(true);
      await api.platform.addProductSprintItem(sprintItemForm.sprintId, {
        backlogItemId: sprintItemForm.backlogItemId,
        estimatePoints: Number(sprintItemForm.estimatePoints) || 1,
      });
      setSprintItemForm((current) => ({ ...current, backlogItemId: '', estimatePoints: 1 }));
      await loadSnapshot();
      await onChanged();
      showSuccess('Item comprometido', 'Backlog entrou no planejamento da sprint.');
    } catch (error) {
      console.error('Error adding sprint item:', error);
      showError('Falha ao inserir item', 'Não foi possível adicionar o backlog na sprint.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRoadmap = async () => {
    const productId = roadmapForm.productId || selectedProductId || products[0]?.id;
    if (!productId || !roadmapForm.title.trim()) {
      showError('Roadmap incompleto', 'Selecione o produto e informe a iniciativa.');
      return;
    }

    try {
      setSaving(true);
      await api.platform.createProductRoadmapItem(productId, {
        title: roadmapForm.title.trim(),
        description: roadmapForm.description.trim() || undefined,
        horizon: roadmapForm.horizon,
        quarter: roadmapForm.horizon === 'quarterly' ? roadmapForm.quarter : undefined,
        year: Number(roadmapForm.year) || new Date().getFullYear(),
        priority: roadmapForm.priority,
      });
      setRoadmapForm({ ...emptyRoadmapForm, productId });
      await loadSnapshot();
      showSuccess('Roadmap atualizado', 'Iniciativa registrada no horizonte do produto.');
    } catch (error) {
      console.error('Error creating roadmap item:', error);
      showError('Falha no roadmap', 'Não foi possível registrar a iniciativa.');
    } finally {
      setSaving(false);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-72 animate-pulse rounded-lg border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900" />;
  }

  if (!snapshot) return null;

  const burnProgress = snapshot.summary.committedPoints > 0
    ? Math.round((snapshot.summary.completedPoints / snapshot.summary.committedPoints) * 100)
    : 0;

  return (
    <Card className="border border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-100 p-3 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CalendarDays size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                Planejamento de produto
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Sprints, capacidade e roadmap</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Planeje ciclos de desenvolvimento, acompanhe pontos concluídos e mantenha iniciativas por trimestre, semestre e ano.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadSnapshot()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Sprints ativas', value: snapshot.summary.activeSprints, icon: Target },
          { label: 'Capacidade', value: `${snapshot.summary.capacityHours}h`, icon: Gauge },
          { label: 'Comprometido', value: `${snapshot.summary.committedPoints} pts`, icon: GitPullRequest },
          { label: 'Concluído', value: `${snapshot.summary.completedPoints} pts`, icon: ListChecks },
          { label: 'Restante', value: `${snapshot.summary.burndownRemainingPoints} pts`, icon: TrendingUp },
          { label: 'Ready', value: snapshot.summary.backlogReadyCount, icon: Map },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900/70">
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                <Icon size={15} />
                <p className="text-sm">{item.label}</p>
              </div>
              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{item.value}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-5 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="font-semibold text-gray-900 dark:text-white">Burndown da sprint ativa</p>
          <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{burnProgress}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${Math.min(100, burnProgress)}%` }} />
        </div>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          {snapshot.summary.completedPoints} de {snapshot.summary.committedPoints} pontos concluídos no escopo acompanhado.
        </p>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(340px,0.8fr)]">
        <section>
          <div className="mb-3 flex items-center gap-2">
            <CalendarDays size={18} className="text-emerald-600 dark:text-emerald-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Sprints</h3>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {snapshot.sprints.slice(0, 8).map((sprint) => (
              <div key={sprint.id} className="rounded-lg bg-white p-4 dark:bg-gray-950">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{sprint.name}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {sprint.productName} · {new Date(sprint.startDate).toLocaleDateString('pt-BR')} a {new Date(sprint.endDate).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold uppercase text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    {sprintStatusLabel[sprint.status]}
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-gray-600 dark:text-gray-300">{sprint.goal || 'Sem objetivo registrado.'}</p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs text-gray-600 dark:text-gray-300">
                  <span>{Number(sprint.capacityHours || 0)}h</span>
                  <span>{sprint.items.reduce((total, item) => total + Number(item.estimatePoints || 0), 0)} pts</span>
                  <span>{sprint.items.filter((item) => item.status === 'done').length}/{sprint.items.length} itens</span>
                </div>
                <div className="mt-3 space-y-2">
                  {sprint.items.slice(0, 4).map((item) => (
                    <div key={item.id} className="rounded-lg bg-gray-50 px-3 py-2 text-sm dark:bg-gray-900">
                      <div className="flex items-center justify-between gap-2">
                        <span className="line-clamp-1 text-gray-700 dark:text-gray-200">{item.backlogTitle}</span>
                        <span className="shrink-0 text-xs font-semibold text-gray-500 dark:text-gray-400">
                          {item.estimatePoints} pts
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{sprintItemStatusLabel[item.status]}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {sprint.status === 'planned' && (
                    <Button size="sm" variant="secondary" onClick={() => void handleSprintStatus(sprint, 'active')} loading={saving}>
                      Ativar
                    </Button>
                  )}
                  {sprint.status === 'active' && (
                    <Button size="sm" variant="success" onClick={() => void handleSprintStatus(sprint, 'completed')} loading={saving}>
                      Concluir
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {snapshot.sprints.length === 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">Nenhuma sprint cadastrada.</p>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
            <h3 className="font-semibold text-gray-900 dark:text-white">Nova sprint</h3>
            <div className="mt-4 space-y-3">
              <Select label="Produto" value={sprintForm.productId} onChange={(event) => setSprintForm((current) => ({ ...current, productId: event.target.value }))} options={productOptions} placeholder="Selecione" />
              <Input label="Nome" value={sprintForm.name} onChange={(event) => setSprintForm((current) => ({ ...current, name: event.target.value }))} />
              <Input label="Objetivo" value={sprintForm.goal} onChange={(event) => setSprintForm((current) => ({ ...current, goal: event.target.value }))} />
              <div className="grid gap-3 md:grid-cols-2">
                <Input label="Início" type="date" value={sprintForm.startDate} onChange={(event) => setSprintForm((current) => ({ ...current, startDate: event.target.value }))} />
                <Input label="Fim" type="date" value={sprintForm.endDate} onChange={(event) => setSprintForm((current) => ({ ...current, endDate: event.target.value }))} />
              </div>
              <Input label="Capacidade (horas)" type="number" value={String(sprintForm.capacityHours)} onChange={(event) => setSprintForm((current) => ({ ...current, capacityHours: Number(event.target.value) }))} />
              <Button onClick={() => void handleCreateSprint()} loading={saving} className="w-full">
                <Plus size={16} />
                Criar sprint
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
            <h3 className="font-semibold text-gray-900 dark:text-white">Comprometer backlog</h3>
            <div className="mt-4 space-y-3">
              <Select label="Sprint" value={sprintItemForm.sprintId} onChange={(event) => setSprintItemForm((current) => ({ ...current, sprintId: event.target.value }))} options={sprintOptions} placeholder="Selecione" />
              <Select label="Item ready" value={sprintItemForm.backlogItemId} onChange={(event) => {
                const item = snapshot.backlogReady.find((candidate: ProductBacklogItem) => candidate.id === event.target.value);
                setSprintItemForm((current) => ({
                  ...current,
                  backlogItemId: event.target.value,
                  estimatePoints: item ? Math.max(1, Math.ceil(Number(item.estimateHours || 1) / 8)) : current.estimatePoints,
                }));
              }} options={backlogOptions} placeholder="Selecione" />
              <Input label="Pontos" type="number" value={String(sprintItemForm.estimatePoints)} onChange={(event) => setSprintItemForm((current) => ({ ...current, estimatePoints: Number(event.target.value) }))} />
              <Button onClick={() => void handleAddSprintItem()} loading={saving} variant="secondary" className="w-full">
                <Plus size={16} />
                Adicionar à sprint
              </Button>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(340px,0.8fr)]">
        <section>
          <div className="mb-3 flex items-center gap-2">
            <Map size={18} className="text-emerald-600 dark:text-emerald-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Roadmap</h3>
          </div>
          <div className="grid gap-3 lg:grid-cols-3">
            {(['quarterly', 'semiannual', 'annual'] as ProductRoadmapItem['horizon'][]).map((horizon) => (
              <div key={horizon} className="rounded-lg bg-white p-4 dark:bg-gray-950">
                <p className="font-semibold text-gray-900 dark:text-white">{roadmapHorizonLabel[horizon]}</p>
                <div className="mt-3 space-y-2">
                  {snapshot.roadmapItems.filter((item) => item.horizon === horizon).slice(0, 5).map((item) => (
                    <div key={item.id} className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">{item.title}</p>
                        <span className="rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                          {roadmapPriorityLabel[item.priority]}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {item.productName} · {item.quarter ? `${item.quarter}/` : ''}{item.year}
                      </p>
                    </div>
                  ))}
                  {snapshot.roadmapItems.filter((item) => item.horizon === horizon).length === 0 && (
                    <p className="text-sm text-gray-500 dark:text-gray-400">Sem iniciativas.</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Nova iniciativa</h3>
          <div className="mt-4 space-y-3">
            <Select label="Produto" value={roadmapForm.productId} onChange={(event) => setRoadmapForm((current) => ({ ...current, productId: event.target.value }))} options={productOptions} placeholder="Selecione" />
            <Input label="Título" value={roadmapForm.title} onChange={(event) => setRoadmapForm((current) => ({ ...current, title: event.target.value }))} />
            <div className="grid gap-3 md:grid-cols-2">
              <Select
                label="Horizonte"
                value={roadmapForm.horizon}
                onChange={(event) => setRoadmapForm((current) => ({ ...current, horizon: event.target.value as ProductRoadmapItem['horizon'] }))}
                options={[
                  { value: 'quarterly', label: 'Trimestral' },
                  { value: 'semiannual', label: 'Semestral' },
                  { value: 'annual', label: 'Anual' },
                ]}
              />
              <Select
                label="Prioridade"
                value={roadmapForm.priority}
                onChange={(event) => setRoadmapForm((current) => ({ ...current, priority: event.target.value as ProductRoadmapItem['priority'] }))}
                options={[
                  { value: 'low', label: 'Baixa' },
                  { value: 'medium', label: 'Média' },
                  { value: 'high', label: 'Alta' },
                  { value: 'critical', label: 'Crítica' },
                ]}
              />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Select
                label="Trimestre"
                value={roadmapForm.quarter}
                onChange={(event) => setRoadmapForm((current) => ({ ...current, quarter: event.target.value }))}
                options={[
                  { value: 'Q1', label: 'Q1' },
                  { value: 'Q2', label: 'Q2' },
                  { value: 'Q3', label: 'Q3' },
                  { value: 'Q4', label: 'Q4' },
                ]}
              />
              <Input label="Ano" type="number" value={String(roadmapForm.year)} onChange={(event) => setRoadmapForm((current) => ({ ...current, year: Number(event.target.value) }))} />
            </div>
            <textarea
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
              rows={3}
              placeholder="Descrição"
              value={roadmapForm.description}
              onChange={(event) => setRoadmapForm((current) => ({ ...current, description: event.target.value }))}
            />
            <Button onClick={() => void handleCreateRoadmap()} loading={saving} className="w-full">
              <Plus size={16} />
              Adicionar ao roadmap
            </Button>
          </div>
        </section>
      </div>

      {(snapshot.riskRadar.length > 0 || snapshot.actionPlan.length > 0) && (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-amber-100 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
            <h3 className="font-semibold text-gray-900 dark:text-white">Riscos do planejamento</h3>
            <div className="mt-3 space-y-2">
              {snapshot.riskRadar.map((risk) => (
                <div key={risk.title} className="rounded-lg bg-white p-3 dark:bg-gray-950">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{risk.title}</p>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{risk.description}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
            <h3 className="font-semibold text-gray-900 dark:text-white">Plano de ação</h3>
            <div className="mt-3 space-y-2">
              {snapshot.actionPlan.map((action) => (
                <div key={action.title} className="rounded-lg bg-white p-3 dark:bg-gray-950">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{action.title}</p>
                    <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">{action.deadline}</span>
                  </div>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{action.ownerRole}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
};
