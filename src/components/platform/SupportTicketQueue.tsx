import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, BookOpen, Bot, GitBranch, Headphones, MessageSquare, Plus, RefreshCcw, Timer, UserCheck } from 'lucide-react';
import type { ClientAccount, KnowledgeArticle, SoftwareProduct, SupportTicket, TicketInteraction } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { DevFirePanel } from './DevFirePanel';
import { SupportEscalationPanel } from './SupportEscalationPanel';

const priorityOptions = [
  { value: 'low', label: 'Baixa' },
  { value: 'medium', label: 'Média' },
  { value: 'high', label: 'Alta' },
  { value: 'critical', label: 'Crítica' },
];

const statusOptions = [
  { value: 'new', label: 'Novo' },
  { value: 'triage', label: 'Em triagem' },
  { value: 'in_progress', label: 'Em atendimento' },
  { value: 'waiting_customer', label: 'Aguardando cliente' },
  { value: 'waiting_development', label: 'Aguardando desenvolvimento' },
  { value: 'resolved', label: 'Resolvido' },
  { value: 'closed', label: 'Fechado' },
  { value: 'reopened', label: 'Reaberto' },
];

const statusLabel = Object.fromEntries(statusOptions.map((option) => [option.value, option.label])) as Record<SupportTicket['status'], string>;
const priorityLabel = Object.fromEntries(priorityOptions.map((option) => [option.value, option.label])) as Record<SupportTicket['priority'], string>;

type TicketAiTriage = {
  category?: string;
  priority?: SupportTicket['priority'];
  tags?: string[];
  routeToDevelopment?: boolean;
  confidence?: number;
  reason?: string;
};

type TicketAssignmentMetadata = {
  mode?: 'manual' | 'auto' | 'unassigned';
  assignedToName?: string | null;
};

const getTicketAiTriage = (ticket?: SupportTicket | null): TicketAiTriage | null => {
  const aiTriage = ticket?.metadata?.aiTriage;
  return aiTriage && typeof aiTriage === 'object' ? aiTriage as TicketAiTriage : null;
};

const getTicketAssignment = (ticket?: SupportTicket | null): TicketAssignmentMetadata | null => {
  const assignment = ticket?.metadata?.assignment;
  return assignment && typeof assignment === 'object' ? assignment as TicketAssignmentMetadata : null;
};

const emptyTicketForm = {
  title: '',
  description: '',
  category: 'geral',
  priority: 'medium' as SupportTicket['priority'],
  clientId: '',
  productId: '',
  assignedTo: '',
};

export const SupportTicketQueue: React.FC = () => (
  <PlatformGuard
    title="Suporte Técnico"
    description="Gerencie chamados, SLA, responsáveis e histórico de atendimento por cliente e produto."
  >
    {({ organizationId }) => <SupportTicketQueueContent organizationId={organizationId} />}
  </PlatformGuard>
);

export const SupportTicketQueueContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const { users } = useData();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [clients, setClients] = useState<Array<Pick<ClientAccount, 'id' | 'company'>>>([]);
  const [products, setProducts] = useState<Array<Pick<SoftwareProduct, 'id' | 'name'> & Partial<Pick<SoftwareProduct, 'modules'>>>>([]);
  const [knowledgeArticles, setKnowledgeArticles] = useState<KnowledgeArticle[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [history, setHistory] = useState<{key:string; state:'loading'|'ready'|'error'; items:TicketInteraction[]} | null>(null);
  const historyKey = JSON.stringify([organizationId, selectedTicketId]);
  const historyContext = useRef({key:historyKey, sequence:0});
  if (historyContext.current.key !== historyKey) historyContext.current = {key:historyKey, sequence:historyContext.current.sequence + 1};
  const visibleHistory = history?.key === historyKey ? history : null;
  const [ticketForm, setTicketForm] = useState(emptyTicketForm);
  const [interactionText, setInteractionText] = useState('');
  const [failedModuleName, setFailedModuleName] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SupportTicket['status']>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | SupportTicket['priority']>('all');
  const [loading, setLoading] = useState(false);
  const [queueState, setQueueState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [catalogState, setCatalogState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [limitedCatalog, setLimitedCatalog] = useState(false);
  const [knowledgeState, setKnowledgeState] = useState<'loading' | 'ready' | 'error'>('loading');
  const loadGeneration = useRef(0);
  const [savingTicket, setSavingTicket] = useState(false);
  const [savingInteraction, setSavingInteraction] = useState(false);
  const [sendingToDevelopment, setSendingToDevelopment] = useState(false);
  const handoffInFlight = useRef(false);

  const consultantOptions = useMemo(
    () =>
      users
        .filter((user) => ['admin_saas', 'project_manager', 'consultant'].includes(user.role))
        .map((user) => ({ value: user.id, label: user.name })),
    [users]
  );

  const clientOptions = useMemo(
    () => clients.map((client) => ({ value: client.id, label: client.company })),
    [clients]
  );

  const productOptions = useMemo(
    () => products.map((product) => ({ value: product.id, label: product.name })),
    [products]
  );

  const selectedTicket = useMemo(
    () => tickets.find((ticket) => ticket.id === selectedTicketId) || null,
    [tickets, selectedTicketId]
  );

  const selectedProductModules = useMemo(() => {
    const productId = selectedTicket?.productId || ticketForm.productId;
    return products.find((product) => product.id === productId)?.modules || [];
  }, [products, selectedTicket?.productId, ticketForm.productId]);

  const selectedTicketIsBug = Boolean(selectedTicket && (
    selectedTicket.category.toLowerCase().includes('bug') ||
    selectedTicket.category.toLowerCase().includes('erro') ||
    selectedTicket.metadata?.aiTriage && typeof selectedTicket.metadata.aiTriage === 'object' &&
      Boolean((selectedTicket.metadata.aiTriage as { routeToDevelopment?: boolean }).routeToDevelopment)
  ));

  const summary = useMemo(() => {
    const now = Date.now();
    return {
      open: tickets.filter((ticket) => !['resolved', 'closed'].includes(ticket.status)).length,
      critical: tickets.filter((ticket) => ticket.priority === 'critical').length,
      overdue: tickets.filter((ticket) => ticket.slaDueAt && new Date(ticket.slaDueAt).getTime() < now && !['resolved', 'closed'].includes(ticket.status)).length,
      development: tickets.filter((ticket) => ticket.status === 'waiting_development').length,
    };
  }, [tickets]);

  const loadData = async (preferredId?: string) => {
    const generation = ++loadGeneration.current;
    setLoading(true);
    setQueueState('loading');
    setCatalogState('loading');
    setLimitedCatalog(false);
    setKnowledgeState('loading');
    setTickets([]); setClients([]); setProducts([]); setKnowledgeArticles([]);
    setSelectedTicketId(null);
    const results = await Promise.allSettled([
      api.platform.getSupportTickets(organizationId, { status: statusFilter, priority: priorityFilter }),
      api.platform.getClients(organizationId),
      api.platform.getProducts(organizationId),
      api.platform.getKnowledgeArticles(organizationId),
    ]);
    if (generation !== loadGeneration.current) return;
    const [ticketResult, clientResult, productResult, articleResult] = results;
    if (ticketResult.status === 'fulfilled' && Array.isArray(ticketResult.value)) {
      setTickets(ticketResult.value);
      setSelectedTicketId(ticketResult.value.some(ticket => ticket.id === preferredId) ? preferredId! : ticketResult.value[0]?.id || null);
      setQueueState('ready');
    } else {
      setQueueState('error');
    }
    if (clientResult.status === 'fulfilled' && Array.isArray(clientResult.value) && productResult.status === 'fulfilled' && Array.isArray(productResult.value)) {
      setClients(clientResult.value); setProducts(productResult.value); setCatalogState('ready');
    } else {
      try {
        const [clientCatalog, productCatalog] = await Promise.all([
          api.platform.getSupportIntakeCatalog(organizationId, 'clients'),
          api.platform.getSupportIntakeCatalog(organizationId, 'products'),
        ]);
        if (generation !== loadGeneration.current) return;
        setClients(clientCatalog.map(item => ({id:item.id, company:item.name})));
        setProducts(productCatalog);
        setLimitedCatalog(true); setCatalogState('ready');
      } catch {
        if (generation !== loadGeneration.current) return;
        setCatalogState('error');
      }
    }
    if (articleResult.status === 'fulfilled' && Array.isArray(articleResult.value)) {
      setKnowledgeArticles(articleResult.value); setKnowledgeState('ready');
    } else {
      setKnowledgeState('error');
    }
    setLoading(false);
  };

  useEffect(() => {
    setTicketForm(emptyTicketForm);
  }, [organizationId]);

  useEffect(() => {
    void loadData();
    return () => { loadGeneration.current++; };
  }, [organizationId, statusFilter, priorityFilter]);

  const refreshInteractions = async (ticketId: string, org: string) => {
    const key = JSON.stringify([org, ticketId]);
    if (historyContext.current.key !== key) return;
    const sequence = ++historyContext.current.sequence;
    setHistory({key,state:'loading',items:[]});
    try {
      const items = await api.platform.getTicketInteractions(ticketId);
      if (!Array.isArray(items)) throw new Error('Resposta de histórico inválida.');
      if (historyContext.current.key === key && historyContext.current.sequence === sequence) setHistory({key,state:'ready',items});
    } catch {
      if (historyContext.current.key === key && historyContext.current.sequence === sequence) setHistory({key,state:'error',items:[]});
    }
  };

  useEffect(() => {
    setInteractionText('');
    if (selectedTicketId) void refreshInteractions(selectedTicketId, organizationId);
    return () => { historyContext.current.sequence++; };
  }, [organizationId, selectedTicketId]);

  useEffect(() => {
    const metadata = selectedTicket?.metadata || {};
    setFailedModuleName(String(metadata.failedModuleName || metadata.failedModule || ''));
  }, [selectedTicketId, selectedTicket?.metadata]);

  const handleCreateTicket = async () => {
    if (catalogState !== 'ready' || queueState !== 'ready') return;
    if (!ticketForm.title.trim()) {
      showError('Título obrigatório', 'Informe o resumo do chamado.');
      return;
    }

    try {
      setSavingTicket(true);
      const created = await api.platform.createSupportTicket({
        organizationId,
        title: ticketForm.title.trim(),
        description: ticketForm.description.trim() || undefined,
        category: ticketForm.category.trim() || 'geral',
        priority: ticketForm.priority,
        clientId: ticketForm.clientId || undefined,
        productId: ticketForm.productId || undefined,
        assignedTo: ticketForm.assignedTo || undefined,
      });
      setTicketForm(emptyTicketForm);
      // Creation returns IDs but not all display names; re-read the authorized queue.
      await loadData(created.id);
      showSuccess('Chamado criado', 'O chamado foi salvo. A lista pode estar filtrada.');
    } catch (error) {
      console.error('Error creating support ticket:', error);
      showError('Não foi possível confirmar o chamado', `${error instanceof Error ? error.message : 'Falha de comunicação.'} Confira a fila antes de tentar novamente.`);
    } finally {
      setSavingTicket(false);
    }
  };

  const handleStatusChange = async (ticket: SupportTicket, status: SupportTicket['status']) => {
    try {
      const updated = await api.platform.updateSupportTicket(ticket.id, { status });
      setTickets((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      await refreshInteractions(ticket.id, organizationId);
      if (['resolved', 'closed'].includes(status)) {
        setKnowledgeArticles(await api.platform.getKnowledgeArticles(organizationId));
      }
      showSuccess('Status atualizado', `Chamado movido para ${statusLabel[status]}.`);
    } catch (error) {
      console.error('Error updating support ticket:', error);
      showError('Falha ao atualizar', 'Não foi possível alterar o chamado; verifique o acesso e recarregue a fila.');
    }
  };

  const handleSendToDevelopment = async (ticket: SupportTicket) => {
    if (handoffInFlight.current) return;
    handoffInFlight.current=true; setSendingToDevelopment(true);
    try {
      const result=await api.platform.handoffSupportTicket(ticket.id, failedModuleName.trim() || undefined);
      setTickets(previous=>previous.map(item=>item.id===ticket.id ? {...item,status:result.status}:item));
      await refreshInteractions(ticket.id, organizationId);
      showSuccess(result.alreadyLinked ? 'Vínculo já existente' : 'Encaminhado ao desenvolvimento', `Item de backlog ${result.backlogItemId}. Nenhuma notificação externa foi enviada.`);
    } catch (error) {
      showError('Não foi possível confirmar o encaminhamento', `${error instanceof Error ? error.message : 'Falha de comunicação.'} Recarregue o chamado antes de repetir.`);
    } finally {handoffInFlight.current=false;setSendingToDevelopment(false);}
  };

  const handleSaveFailedModule = async () => {
    if (!selectedTicket || !failedModuleName.trim()) return;

    try {
      const updated = await api.platform.updateSupportTicket(selectedTicket.id, {
        category: selectedTicket.category.toLowerCase().includes('bug') ? selectedTicket.category : 'bug',
        metadata: {
          failedModuleName: failedModuleName.trim(),
          failedModule: failedModuleName.trim(),
          failureModuleRegisteredAt: new Date().toISOString(),
        },
      });
      setTickets((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      await refreshInteractions(selectedTicket.id, organizationId);
      showSuccess('Módulo vinculado', 'O módulo com falha foi registrado no chamado.');
    } catch (error) {
      console.error('Error saving failed module:', error);
      showError('Falha ao salvar módulo', 'Não foi possível vincular o módulo ao chamado.');
    }
  };

  const handleAddInteraction = async () => {
    if (!selectedTicketId || !interactionText.trim()) {
      showError('Interação vazia', 'Informe o comentário do atendimento.');
      return;
    }

    try {
      setSavingInteraction(true);
      await api.platform.addTicketInteraction(selectedTicketId, {
        content: interactionText.trim(),
        interactionType: 'comment',
      });
      const key = JSON.stringify([organizationId, selectedTicketId]);
      if (historyContext.current.key === key) {
        setInteractionText('');
        await refreshInteractions(selectedTicketId, organizationId);
      }
      showSuccess('Interação registrada', 'O histórico do chamado foi atualizado.');
    } catch (error) {
      console.error('Error adding ticket interaction:', error);
      showError('Falha ao registrar interação', 'Não foi possível salvar o comentário.');
    } finally {
      setSavingInteraction(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Suporte Técnico</h1>
        <p className="text-gray-600 dark:text-gray-300">
          Fila operacional para triagem, atendimento, SLA e histórico por cliente e produto.
        </p>
      </div>

      <p className="text-xs text-gray-500">Contagens da fila carregada para os filtros selecionados; não são totais globais.</p>
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <Headphones className="text-accent-600 dark:text-accent-300" size={22} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Abertos</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{queueState === 'ready' ? summary.open : '—'}</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <AlertCircle className="text-red-600 dark:text-red-300" size={22} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Críticos</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{queueState === 'ready' ? summary.critical : '—'}</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <Timer className="text-amber-600 dark:text-amber-300" size={22} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">SLA vencido</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{queueState === 'ready' ? summary.overdue : '—'}</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <GitBranch className="text-sky-600 dark:text-sky-300" size={22} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Aguardando desenvolvimento</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{queueState === 'ready' ? summary.development : '—'}</p>
            </div>
          </div>
        </div>
      </div>

      <SupportEscalationPanel organizationId={organizationId} />

      <DevFirePanel organizationId={organizationId} tickets={tickets} users={users} onChanged={loadData} />

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Fila de chamados</h2>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} options={[{ value: 'all', label: 'Todos status' }, ...statusOptions]} />
              <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as typeof priorityFilter)} options={[{ value: 'all', label: 'Todas prioridades' }, ...priorityOptions]} />
              <Button variant="ghost" onClick={() => void loadData()} loading={loading}>
                <RefreshCcw size={16} />
                Recarregar
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            {queueState === 'error' ? <p role="alert" className="text-sm text-red-700">Não foi possível carregar a fila. Recarregue antes de concluir que não há chamados.</p> :
             queueState === 'loading' ? <p role="status" className="text-sm">Carregando chamados...</p> :
             tickets.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum chamado encontrado para os filtros atuais.</p>
            ) : (
              tickets.map((ticket) => (
                (() => {
                  const aiTriage = getTicketAiTriage(ticket);
                  const assignment = getTicketAssignment(ticket);
                  return (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => setSelectedTicketId(ticket.id)}
                  className={`w-full rounded-lg border p-4 text-left transition ${
                    selectedTicketId === ticket.id
                      ? 'border-accent-400 bg-accent-50 dark:border-accent-500 dark:bg-accent-900/20'
                      : 'border-gray-200 bg-gray-50 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900/60'
                  }`}
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{ticket.title}</h3>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                        {ticket.clientName || 'Cliente não informado'} • {ticket.productName || 'Produto não informado'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        {statusLabel[ticket.status]}
                      </span>
                      <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-300">
                        {priorityLabel[ticket.priority]}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2 text-sm text-gray-600 dark:text-gray-300 md:grid-cols-2">
                    <p><UserCheck size={14} className="mr-2 inline" />{ticket.assignedToName || 'Sem responsável'}</p>
                    <p><Timer size={14} className="mr-2 inline" />SLA: {ticket.slaDueAt ? new Date(ticket.slaDueAt).toLocaleString('pt-BR') : 'Sem prazo'}</p>
                  </div>
                  {aiTriage && (
                    <div className="mt-3 rounded-lg border border-sky-100 bg-sky-50 px-3 py-2 text-xs text-sky-800 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-200">
                      <Bot size={14} className="mr-2 inline" />
                      IA: {aiTriage.category || ticket.category} / {aiTriage.priority || ticket.priority}
                      {aiTriage.routeToDevelopment ? ' • sugere desenvolvimento' : ' • suporte inicial'}
                      {assignment?.mode === 'auto' ? ` • atribuição automática${assignment.assignedToName ? ` para ${assignment.assignedToName}` : ''}` : ''}
                    </div>
                  )}
                </button>
                  );
                })()
              ))
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Novo chamado</h2>
            </div>

            <div className="space-y-4">
              {limitedCatalog && <p className="text-sm text-gray-600">Catálogo reduzido de atendimento. Nomes de módulos não estão disponíveis nesta consulta.</p>}
              {catalogState === 'error' && <p role="alert" className="text-sm text-red-700">Clientes ou produtos indisponíveis. A abertura está bloqueada enquanto os catálogos não puderem ser carregados; recarregue ou peça acesso à gestão.</p>}
              <Input label="Título" value={ticketForm.title} onChange={(e) => setTicketForm({ ...ticketForm, title: e.target.value })} />
              <Select label="Cliente" value={ticketForm.clientId} onChange={(e) => setTicketForm({ ...ticketForm, clientId: e.target.value })} options={clientOptions} placeholder="Selecione" />
              <Select label="Produto" value={ticketForm.productId} onChange={(e) => setTicketForm({ ...ticketForm, productId: e.target.value })} options={productOptions} placeholder="Selecione" />
              <Select label="Responsável" value={ticketForm.assignedTo} onChange={(e) => setTicketForm({ ...ticketForm, assignedTo: e.target.value })} options={consultantOptions} placeholder="Selecione" />
              <Input label="Categoria" value={ticketForm.category} onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })} />
              <Select label="Prioridade" value={ticketForm.priority} onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value as SupportTicket['priority'] })} options={priorityOptions} />
              <textarea
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                rows={3}
                placeholder="Descrição do problema"
                value={ticketForm.description}
                onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
              />
              <Button onClick={handleCreateTicket} loading={savingTicket} disabled={catalogState !== 'ready' || queueState !== 'ready'}>
                <Plus size={16} />
                Abrir chamado
              </Button>
            </div>
          </Card>

          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="mb-4 flex items-center gap-2">
              <BookOpen size={20} className="text-emerald-600 dark:text-emerald-300" />
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Base de conhecimento</h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  Artigos gerados ao resolver chamados.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {knowledgeArticles.slice(0, 5).map((article) => (
                <div key={article.id} className="rounded-lg border border-emerald-100 bg-emerald-50 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">{article.title}</p>
                      <p className="mt-1 line-clamp-2 text-sm text-gray-600 dark:text-gray-300">{article.summary}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-white px-2 py-1 text-[11px] font-semibold uppercase text-emerald-700 dark:bg-gray-900 dark:text-emerald-300">
                      {article.status}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <span>{article.clientName || 'Sem cliente'}</span>
                    <span>{article.productName || 'Sem produto'}</span>
                  </div>
                </div>
              ))}
              {knowledgeState === 'error' && <p role="alert" className="text-sm text-red-700">Não foi possível carregar a base de conhecimento.</p>}
              {knowledgeState === 'ready' && knowledgeArticles.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Resolva um chamado para gerar o primeiro artigo automaticamente.
                </p>
              )}
            </div>
          </Card>

          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Histórico</h2>
              {selectedTicket ? (
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{selectedTicket.title}</p>
              ) : null}
            </div>

            {selectedTicket ? (
              <div className="space-y-4">
                {(() => {
                  const aiTriage = getTicketAiTriage(selectedTicket);
                  const assignment = getTicketAssignment(selectedTicket);
                  return aiTriage ? (
                    <div className="rounded-lg border border-sky-100 bg-sky-50 p-3 dark:border-sky-900/50 dark:bg-sky-950/30">
                      <div className="flex items-start gap-2">
                        <Bot size={18} className="mt-0.5 text-sky-700 dark:text-sky-300" />
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 dark:text-white">Triagem por regras</p>
                          <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                            {aiTriage.reason || 'Chamado classificado automaticamente na entrada do suporte.'}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2 text-xs">
                            <span className="rounded-full bg-white px-2 py-1 font-semibold text-sky-800 dark:bg-gray-900 dark:text-sky-200">
                              {aiTriage.category || selectedTicket.category}
                            </span>
                            <span className="rounded-full bg-white px-2 py-1 font-semibold text-sky-800 dark:bg-gray-900 dark:text-sky-200">
                              {aiTriage.priority || selectedTicket.priority}
                            </span>
                            {typeof aiTriage.confidence === 'number' && (
                              <span className="rounded-full bg-white px-2 py-1 font-semibold text-sky-800 dark:bg-gray-900 dark:text-sky-200">
                                {Math.round(aiTriage.confidence * 100)}% pontuação da regra (não validada)
                              </span>
                            )}
                            {assignment?.mode && (
                              <span className="rounded-full bg-white px-2 py-1 font-semibold text-sky-800 dark:bg-gray-900 dark:text-sky-200">
                                {assignment.mode === 'auto' ? 'atribuição automática' : assignment.mode === 'manual' ? 'atribuição manual' : 'sem atendente'}
                              </span>
                            )}
                          </div>

                        </div>
                      </div>
                    </div>
                  ) : null;
                })()}

                <Select
                  label="Status"
                  value={selectedTicket.status}
                  onChange={(e) => void handleStatusChange(selectedTicket, e.target.value as SupportTicket['status'])}
                  options={statusOptions.map(option=>option.value==='waiting_development' && selectedTicket.status!=='waiting_development' ? {...option,disabled:true} : option)}
                  helperText="Para aguardar desenvolvimento, use o encaminhamento abaixo."
                />
                <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                  <p className="mb-2 text-sm text-gray-600 dark:text-gray-300">O encaminhamento cria um item vinculado ao chamado e registra o histórico. Exige produto e empresa vinculados; não envia notificação externa.</p>
                  <Button size="sm" variant="secondary" onClick={()=>void handleSendToDevelopment(selectedTicket)} loading={sendingToDevelopment}
                    disabled={!selectedTicket.productId || ['resolved','closed'].includes(selectedTicket.status)}>
                    <GitBranch size={16} /> {selectedTicket.status==='waiting_development' ? 'Verificar vínculo com desenvolvimento' : 'Encaminhar ao desenvolvimento'}
                  </Button>
                  {!selectedTicket.productId && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Este chamado não possui produto vinculado.</p>}
                </div>

                {selectedTicketIsBug && (
                  <div className="rounded-lg border border-amber-100 bg-amber-50 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">Módulo/Tela com falha</p>
                    <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                      Essa informação alimenta o relatório interno de módulos que mais geram chamados.
                    </p>
                    <div className="mt-3 space-y-3">
                      {selectedProductModules.length > 0 ? (
                        <Select
                          value={failedModuleName}
                          onChange={(event) => setFailedModuleName(event.target.value)}
                          options={selectedProductModules.map((module) => ({ value: module.name, label: module.name }))}
                          placeholder="Selecione o módulo"
                        />
                      ) : (
                        <Input
                          value={failedModuleName}
                          onChange={(event) => setFailedModuleName(event.target.value)}
                          placeholder="Ex.: Financeiro, NF-e, Login, PDV"
                        />
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleSaveFailedModule()}
                        disabled={!failedModuleName.trim()}
                      >
                        Salvar módulo
                      </Button>
                    </div>
                  </div>
                )}

                <div className="max-h-64 space-y-3 overflow-auto pr-1">
                  {!visibleHistory || visibleHistory.state === 'loading' ? (
                    <p>Carregando histórico...</p>
                  ) : visibleHistory.state === 'error' ? (
                    <div role="alert">Não foi possível carregar o histórico. <button type="button" className="underline" onClick={() => selectedTicketId && void refreshInteractions(selectedTicketId, organizationId)}>Tentar novamente</button></div>
                  ) : visibleHistory.items.length === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma interação registrada.</p>
                  ) : (
                    visibleHistory.items.map((interaction) => (
                      <div key={interaction.id} className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900/60">
                        <p className="text-sm text-gray-900 dark:text-white">{interaction.content}</p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          {interaction.authorName || 'Sistema'} • {new Date(interaction.createdAt).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <textarea
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                  rows={3}
                  placeholder="Registrar interação"
                  value={interactionText}
                  onChange={(e) => setInteractionText(e.target.value)}
                />
                <Button onClick={handleAddInteraction} loading={savingInteraction} variant="secondary">
                  <MessageSquare size={16} />
                  Registrar interação
                </Button>
              </div>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">Selecione um chamado para ver o histórico.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
