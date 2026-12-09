import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Eye, FileText, GraduationCap, Headphones, ListTodo, MessageSquare, Milestone, RefreshCcw } from 'lucide-react';
import type { ClientPortalProjectSummary, ClientPortalSnapshot, ClientPortalTicketSnapshot, SupportTicket } from '../../types';
import { api } from '../../services/api';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { StatusBadge } from '../common/StatusBadge';
import { useToast } from '../../contexts/ToastContext';
import { useTenantContext } from '../../hooks/useTenantContext';
import { useTenantAccess } from '../../hooks/useTenantAccess';
import { ClientPortalOverview } from './ClientPortalOverview';

export const ClientPortalMonitor: React.FC = () => (
  <PlatformGuard
    title="Portal do Cliente"
    description="Acompanhe a visão que o cliente final tem da implantação, com progresso, agenda, documentos e pendências."
  >
    {({ organizationId }) => <ClientPortalMode organizationId={organizationId} />}
  </PlatformGuard>
);

const ClientPortalMode: React.FC<{organizationId: string}> = ({organizationId}) => {
  const { authUser } = useTenantContext();
  const { access, loading } = useTenantAccess();
  if (!authUser || loading || !access) return <p role="status">Não foi possível confirmar o perfil do portal. Tente novamente após atualizar a página.</p>;
  return authUser.role === 'client_director' || access.role === 'cliente'
    ? <ClientPortalOverview key={`${organizationId}:${authUser.id || ''}`} organizationId={organizationId} userId={authUser.id || ''} />
    : <ClientPortalMonitorContent organizationId={organizationId} />;
};

const ClientPortalMonitorContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const { authUser } = useTenantContext();
  const [projects, setProjects] = useState<ClientPortalProjectSummary[]>([]);
  const [projectId, setProjectId] = useState('');
  const [snapshot, setSnapshot] = useState<ClientPortalSnapshot | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [ticketSnapshot, setTicketSnapshot] = useState<ClientPortalTicketSnapshot | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingSnapshot, setLoadingSnapshot] = useState(false);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingTicketDetail, setLoadingTicketDetail] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [busyAppointmentId, setBusyAppointmentId] = useState<string | null>(null);
  const [busyPhaseApprovalId, setBusyPhaseApprovalId] = useState<string | null>(null);
  const [busyDocumentApprovalId, setBusyDocumentApprovalId] = useState<string | null>(null);
  const [busyChecklistItemId, setBusyChecklistItemId] = useState<string | null>(null);
  const [portalDocumentFile, setPortalDocumentFile] = useState<File | null>(null);
  const [portalDocumentPhaseId, setPortalDocumentPhaseId] = useState('');
  const [portalDocumentTitle, setPortalDocumentTitle] = useState('');
  const [portalDocumentCategory, setPortalDocumentCategory] = useState('portal_cliente');
  const [portalDocumentLoading, setPortalDocumentLoading] = useState(false);

  const isClientRole = authUser?.role === 'client_director';

  const loadProjects = async () => {
    try {
      setLoadingProjects(true);
      const rows = await api.platform.getClientPortalProjects(organizationId);
      setProjects(rows);
      setProjectId((current) => current || rows[0]?.projectId || '');
    } catch (error) {
      console.error('Error loading portal projects:', error);
      showError('Falha ao carregar portal', 'Não foi possível carregar os projetos disponíveis no portal.');
    } finally {
      setLoadingProjects(false);
    }
  };

  const loadTickets = async () => {
    try {
      setLoadingTickets(true);
      const rows = await api.platform.getClientPortalTickets(organizationId);
      setTickets(rows);
      setSelectedTicketId((current) => current || rows[0]?.id || '');
    } catch (error) {
      console.error('Error loading portal tickets:', error);
      showError('Falha ao carregar chamados', 'Não foi possível carregar os chamados do portal.');
    } finally {
      setLoadingTickets(false);
    }
  };

  const loadSnapshot = async (nextProjectId: string) => {
    if (!nextProjectId) {
      setSnapshot(null);
      return;
    }

    try {
      setLoadingSnapshot(true);
      setSnapshot(await api.platform.getClientPortalSnapshot(nextProjectId));
    } catch (error) {
      console.error('Error fetching portal snapshot:', error);
      showError('Falha ao carregar portal', 'Não foi possível montar a visão detalhada do cliente.');
      setSnapshot(null);
    } finally {
      setLoadingSnapshot(false);
    }
  };

  const loadTicketSnapshot = async (ticketId: string) => {
    if (!ticketId) {
      setTicketSnapshot(null);
      return;
    }

    try {
      setLoadingTicketDetail(true);
      setTicketSnapshot(await api.platform.getClientPortalTicket(ticketId));
    } catch (error) {
      console.error('Error fetching portal ticket:', error);
      showError('Falha ao carregar chamado', 'Não foi possível montar a visão detalhada do chamado.');
      setTicketSnapshot(null);
    } finally {
      setLoadingTicketDetail(false);
    }
  };

  useEffect(() => {
    void loadProjects();
    void loadTickets();
  }, [organizationId]);

  useEffect(() => {
    setPortalDocumentPhaseId('');
    setPortalDocumentFile(null);
    if (projectId) {
      void loadSnapshot(projectId);
    }
  }, [projectId]);

  useEffect(() => {
    if (selectedTicketId) {
      void loadTicketSnapshot(selectedTicketId);
    }
  }, [selectedTicketId]);

  const selectedProject = useMemo(
    () => projects.find((project) => project.projectId === projectId) ?? null,
    [projects, projectId]
  );

  const selectedTicket = useMemo(
    () => tickets.find((ticket) => ticket.id === selectedTicketId) ?? ticketSnapshot?.ticket ?? null,
    [tickets, selectedTicketId, ticketSnapshot]
  );

  const openTickets = useMemo(
    () => tickets.filter((ticket) => !['resolved', 'closed'].includes(ticket.status)).length,
    [tickets]
  );

  const handleCommentSubmit = async () => {
    if (!projectId || !commentText.trim()) return;

    try {
      setCommentLoading(true);
      const nextSnapshot = await api.platform.addClientPortalComment(projectId, commentText.trim());
      setSnapshot(nextSnapshot);
      setCommentText('');
      showSuccess('Comentário enviado', 'A mensagem foi publicada no portal do projeto.');
    } catch (error) {
      console.error('Error adding portal comment:', error);
      showError('Falha ao comentar', 'Não foi possível publicar a mensagem no portal.');
    } finally {
      setCommentLoading(false);
    }
  };

  const handleConfirmAppointment = async (appointmentId: string) => {
    try {
      setBusyAppointmentId(appointmentId);
      const nextSnapshot = await api.platform.confirmClientPortalAppointment(appointmentId);
      setSnapshot(nextSnapshot);
      showSuccess('Agenda confirmada', 'O compromisso foi confirmado no portal.');
    } catch (error) {
      console.error('Error confirming portal appointment:', error);
      showError('Falha ao confirmar agenda', 'Não foi possível confirmar esse compromisso.');
    } finally {
      setBusyAppointmentId(null);
    }
  };

  const handlePortalDocumentUpload = async () => {
    if (!projectId || !portalDocumentFile) return;

    try {
      setPortalDocumentLoading(true);
      const nextSnapshot = await api.platform.uploadClientPortalDocument({
        projectId,
        file: portalDocumentFile,
        projectPhaseId: portalDocumentPhaseId || undefined,
        title: portalDocumentTitle.trim() || undefined,
        category: portalDocumentCategory.trim() || undefined,
      });
      setSnapshot(nextSnapshot);
      setPortalDocumentFile(null);
      setPortalDocumentTitle('');
      setPortalDocumentPhaseId('');
      setPortalDocumentCategory('portal_cliente');
      showSuccess('Documento enviado', 'O arquivo foi publicado no portal e entrou no fluxo de aprovação.');
    } catch (error) {
      console.error('Error uploading portal document:', error);
      showError('Falha ao enviar documento', error instanceof Error ? error.message : 'Não foi possível enviar o arquivo pelo portal.');
    } finally {
      setPortalDocumentLoading(false);
    }
  };

  const handleApprovePhase = async (projectPhaseId: string) => {
    if (!projectId) return;

    try {
      setBusyPhaseApprovalId(projectPhaseId);
      const nextSnapshot = await api.platform.approveClientPortalPhase(projectId, projectPhaseId);
      setSnapshot(nextSnapshot);
      showSuccess('Fase homologada', 'A etapa foi aprovada pelo cliente no portal.');
    } catch (error) {
      console.error('Error approving portal phase:', error);
      showError('Falha ao homologar fase', error instanceof Error ? error.message : 'Não foi possível aprovar essa etapa no portal.');
    } finally {
      setBusyPhaseApprovalId(null);
    }
  };

  const handleApproveDocument = async (documentId: string) => {
    try {
      setBusyDocumentApprovalId(documentId);
      const nextSnapshot = await api.platform.approveClientPortalDocument(documentId);
      setSnapshot(nextSnapshot);
      showSuccess('Documento homologado', 'O documento foi aprovado pelo cliente no portal.');
    } catch (error) {
      console.error('Error approving portal document:', error);
      showError('Falha ao aprovar documento', error instanceof Error ? error.message : 'Não foi possível homologar esse documento.');
    } finally {
      setBusyDocumentApprovalId(null);
    }
  };

  const handleCompleteChecklistItem = async (checklistItemId: string) => {
    try {
      setBusyChecklistItemId(checklistItemId);
      const nextSnapshot = await api.platform.completeClientPortalChecklistItem(checklistItemId);
      setSnapshot(nextSnapshot);
      showSuccess('Checklist atualizado', 'A pendência foi marcada como concluída no portal.');
    } catch (error) {
      console.error('Error completing portal checklist item:', error);
      showError('Falha ao concluir checklist', 'Não foi possível atualizar essa pendência.');
    } finally {
      setBusyChecklistItemId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Portal do Cliente</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-300">
            {isClientRole
              ? 'Acompanhe o andamento da sua implantação com transparência sobre agenda, fases e entregas compartilhadas.'
              : 'Visualize o portal do cliente com a mesma leitura de progresso, agenda e documentos compartilhados.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="min-w-[280px]">
            <Select
              label="Projeto do portal"
              value={projectId}
              onChange={(event) => setProjectId(event.target.value)}
              options={projects.map((project) => ({ value: project.projectId, label: project.projectName }))}
              placeholder="Selecione um projeto"
            />
          </div>
          <Button
            variant="ghost"
            icon={RefreshCcw}
            onClick={() => {
              void loadProjects();
              void loadTickets();
            }}
            loading={loadingProjects || loadingSnapshot || loadingTickets || loadingTicketDetail}
          >
            Atualizar
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-4">
        {projects.slice(0, 4).map((project) => (
          <button
            key={project.projectId}
            onClick={() => setProjectId(project.projectId)}
            className={`rounded-3xl border p-4 text-left transition hover:-translate-y-1 hover:shadow-xl ${
              project.projectId === projectId
                ? 'border-accent-500 bg-accent-50 shadow-lg dark:border-accent-400 dark:bg-accent-900/20'
                : 'border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80'
            }`}
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-accent-700 dark:text-accent-300">
              {project.clientName || 'Cliente'}
            </p>
            <p className="mt-2 text-lg font-semibold text-gray-900 dark:text-white">{project.projectName}</p>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              {project.progressPercentual}% • {project.status}
            </p>
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              {project.pendingTasks} pendência(s) • {project.visibleDocuments} documento(s)
            </p>
          </button>
        ))}
      </div>

      {selectedProject && (
        <Card className="border border-gray-200/70 bg-gradient-to-r from-white to-sky-50 dark:border-gray-700 dark:from-gray-800 dark:to-gray-900">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-accent-700 dark:text-accent-300">
                Resumo executivo do cliente
              </p>
              <h2 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">{selectedProject.projectName}</h2>
              <p className="mt-2 text-gray-600 dark:text-gray-300">
                {selectedProject.clientName || 'Cliente'} • Status {selectedProject.status}
                {selectedProject.forecastDate ? ` • Go Live previsto em ${new Date(`${selectedProject.forecastDate}T00:00:00`).toLocaleDateString('pt-BR')}` : ''}
              </p>
            </div>
            <div className="rounded-3xl bg-accent-100 px-6 py-4 text-center dark:bg-accent-900/30">
              <p className="text-xs font-semibold uppercase tracking-wide text-accent-700 dark:text-accent-300">Progresso</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{selectedProject.progressPercentual}%</p>
            </div>
          </div>
        </Card>
      )}

      {loadingSnapshot && (
        <Card className="border border-gray-200/70 bg-white/90 p-6 text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-800/80 dark:text-gray-400">
          Carregando visão detalhada do portal...
        </Card>
      )}

      {snapshot && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-4">
            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="flex items-center gap-3">
                <Milestone size={18} className="text-accent-600 dark:text-accent-300" />
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Fases</p>
                  <p className="text-xl font-semibold text-gray-900 dark:text-white">{snapshot.phases.length}</p>
                </div>
              </div>
            </Card>
            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="flex items-center gap-3">
                <CalendarClock size={18} className="text-accent-600 dark:text-accent-300" />
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Agenda</p>
                  <p className="text-xl font-semibold text-gray-900 dark:text-white">{snapshot.appointments.length}</p>
                </div>
              </div>
            </Card>
            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="flex items-center gap-3">
                <FileText size={18} className="text-accent-600 dark:text-accent-300" />
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Documentos</p>
                  <p className="text-xl font-semibold text-gray-900 dark:text-white">{snapshot.documents.length}</p>
                </div>
              </div>
            </Card>
            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="flex items-center gap-3">
                <ListTodo size={18} className="text-accent-600 dark:text-accent-300" />
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Pendências</p>
                  <p className="text-xl font-semibold text-gray-900 dark:text-white">{snapshot.pendingTasks.length}</p>
                </div>
              </div>
            </Card>
            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="flex items-center gap-3">
                <Headphones size={18} className="text-accent-600 dark:text-accent-300" />
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Chamados</p>
                  <p className="text-xl font-semibold text-gray-900 dark:text-white">{openTickets}</p>
                </div>
              </div>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Headphones size={18} className="text-accent-600 dark:text-accent-300" />
                  <h3 className="font-semibold text-gray-900 dark:text-white">Chamados e solicitações</h3>
                </div>
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{tickets.length} total</span>
              </div>
              <div className="space-y-3">
                {loadingTickets ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">Carregando chamados...</p>
                ) : tickets.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum chamado ou solicitação disponível no portal.</p>
                ) : (
                  tickets.map((ticket) => (
                    <button
                      key={ticket.id}
                      type="button"
                      onClick={() => setSelectedTicketId(ticket.id)}
                      className={`w-full rounded-2xl border px-4 py-3 text-left transition hover:border-accent-300 hover:bg-accent-50 dark:hover:border-accent-700 dark:hover:bg-accent-900/20 ${
                        selectedTicketId === ticket.id
                          ? 'border-accent-500 bg-accent-50 dark:border-accent-500 dark:bg-accent-900/20'
                          : 'border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-900/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-gray-900 dark:text-white">{ticket.title}</p>
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {ticket.category} • {ticket.priority} • Atualizado em {new Date(ticket.updatedAt).toLocaleString('pt-BR')}
                          </p>
                        </div>
                        <StatusBadge status={ticket.status} size="sm" />
                      </div>
                    </button>
                  ))
                )}
              </div>
            </Card>

            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="mb-4 flex items-center gap-2">
                <MessageSquare size={18} className="text-accent-600 dark:text-accent-300" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Detalhe do chamado</h3>
              </div>
              {loadingTicketDetail ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Carregando detalhe do chamado...</p>
              ) : selectedTicket ? (
                <div className="space-y-5">
                  <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-900/60">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">{selectedTicket.title}</p>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                          {selectedTicket.description || 'Sem descrição complementar.'}
                        </p>
                      </div>
                      <StatusBadge status={selectedTicket.status} size="sm" />
                    </div>
                    <div className="mt-4 grid gap-3 text-sm text-gray-600 dark:text-gray-300 sm:grid-cols-3">
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Categoria</p>
                        <p className="font-medium text-gray-900 dark:text-white">{selectedTicket.category}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Prioridade</p>
                        <p className="font-medium text-gray-900 dark:text-white">{selectedTicket.priority}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">SLA</p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {selectedTicket.slaDueAt ? new Date(selectedTicket.slaDueAt).toLocaleString('pt-BR') : 'Sem prazo'}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">Atualizações públicas</p>
                    {ticketSnapshot?.interactions.length ? (
                      ticketSnapshot.interactions.map((interaction) => (
                        <div key={interaction.id} className="rounded-2xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-900/60">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {interaction.authorName || 'Equipe de atendimento'}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {new Date(interaction.createdAt).toLocaleString('pt-BR')}
                            </p>
                          </div>
                          <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">{interaction.content}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500 dark:text-gray-400">As próximas mudanças de status aparecerão aqui automaticamente.</p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">Selecione um chamado para acompanhar o histórico.</p>
              )}
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="mb-4 flex items-center gap-2">
                <Milestone size={18} className="text-accent-600 dark:text-accent-300" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Fases da implantação</h3>
              </div>
              <div className="space-y-3">
                {snapshot.phases.map((phase) => (
                  <div key={phase.id} className="rounded-2xl border border-gray-200/70 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/60">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white">{phase.name}</p>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                          {phase.status} • {phase.progressPercentual}%
                        </p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Homologação do cliente: {phase.clientApprovalStatus === 'approved' && phase.clientApprovalVerified ? 'aprovada' : phase.clientApprovalStatus === 'approved' ? 'aceite anterior não verificado; confirme novamente' : 'pendente'}
                        </p>
                      </div>
                      <div className="text-right text-xs text-gray-500 dark:text-gray-400">
                        {phase.targetDate && <p>Meta: {new Date(`${phase.targetDate}T00:00:00`).toLocaleDateString('pt-BR')}</p>}
                        {phase.completedAt && <p>Concluída em {new Date(phase.completedAt).toLocaleDateString('pt-BR')}</p>}
                        {phase.clientApprovedAt && (
                          <p>{phase.clientApprovalVerified ? 'Cliente aprovou em' : 'Registro anterior em'} {new Date(phase.clientApprovedAt).toLocaleDateString('pt-BR')}</p>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                      <div className="h-full rounded-full bg-accent-500 transition-all" style={{ width: `${phase.progressPercentual}%` }} />
                    </div>
                    {snapshot.permissions.canApprovePhase && phase.status === 'completed' && (phase.clientApprovalStatus !== 'approved' || !phase.clientApprovalVerified) && (
                      <div className="mt-3 flex justify-end">
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={busyPhaseApprovalId === phase.id}
                          onClick={() => void handleApprovePhase(phase.id)}
                        >
                          Aprovar etapa
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="mb-4 flex items-center gap-2">
                <CalendarClock size={18} className="text-accent-600 dark:text-accent-300" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Agenda compartilhada</h3>
              </div>
              <div className="space-y-3">
                {snapshot.appointments.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum compromisso compartilhado no momento.</p>
                ) : (
                  snapshot.appointments.map((appointment) => (
                    <div key={appointment.id} className="rounded-2xl bg-gray-50 px-4 py-3 text-sm dark:bg-gray-900/60">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{appointment.type}</p>
                          <p className="mt-1 text-gray-500 dark:text-gray-400">
                            {new Date(`${appointment.appointmentDate}T00:00:00`).toLocaleDateString('pt-BR')} • {appointment.appointmentTime} • {appointment.status}
                          </p>
                        </div>
                        {snapshot.permissions.canConfirmAppointments && appointment.status === 'scheduled' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={busyAppointmentId === appointment.id}
                            onClick={() => void handleConfirmAppointment(appointment.id)}
                          >
                            Confirmar
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="mb-4 flex items-center gap-2">
                <ListTodo size={18} className="text-accent-600 dark:text-accent-300" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Tarefas pendentes</h3>
              </div>
              <div className="space-y-3">
                {snapshot.pendingTasks.map((task) => (
                  <div key={task.id} className="rounded-xl bg-gray-50 px-3 py-2 text-sm dark:bg-gray-900/60">
                    <p className="font-medium text-gray-900 dark:text-white">{task.title}</p>
                    <p className="text-gray-500 dark:text-gray-400">{task.status} • {task.dueDate || 'Sem prazo'}</p>
                  </div>
                ))}
                {snapshot.pendingTasks.length === 0 && (
                  <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma pendência operacional compartilhada.</p>
                )}
              </div>
            </Card>

            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="mb-4 flex items-center gap-2">
                <GraduationCap size={18} className="text-accent-600 dark:text-accent-300" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Treinamentos</h3>
              </div>
              <div className="space-y-3">
                {snapshot.trainings.map((training) => (
                  <div key={training.id} className="rounded-xl bg-gray-50 px-3 py-2 text-sm dark:bg-gray-900/60">
                    <p className="font-medium text-gray-900 dark:text-white">{training.moduleName}</p>
                    <p className="text-gray-500 dark:text-gray-400">{training.trainingDate} • {training.status}</p>
                  </div>
                ))}
                {snapshot.trainings.length === 0 && (
                  <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum treinamento visível no momento.</p>
                )}
              </div>
            </Card>

            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="mb-4 flex items-center gap-2">
                <FileText size={18} className="text-accent-600 dark:text-accent-300" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Documentos</h3>
              </div>
              {!snapshot.permissions.canUploadDocuments && <p className="mb-4 text-sm text-gray-500">Envio não disponível para este perfil ou ambiente.</p>}
              {snapshot.permissions.canUploadDocuments && (
                <div className="mb-4 space-y-3 rounded-2xl bg-gray-50 p-4 dark:bg-gray-900/60">
                  <Input
                    label="Titulo do documento"
                    value={portalDocumentTitle}
                    onChange={(event) => setPortalDocumentTitle(event.target.value)}
                    placeholder="Ex.: Planilha de cadastro inicial"
                  />
                  <Input
                    label="Categoria"
                    value={portalDocumentCategory}
                    onChange={(event) => setPortalDocumentCategory(event.target.value)}
                    placeholder="portal_cliente"
                  />
                  <Select label="Fase (opcional)" value={portalDocumentPhaseId} onChange={(event) => setPortalDocumentPhaseId(event.target.value)} options={snapshot.phases.map((phase) => ({ value: phase.id, label: phase.name }))} placeholder="Sem fase vinculada" />
                  <p className="text-xs text-gray-500">Sem fase vinculada, o documento não integra a proteção e o registro do aceite da etapa. PDF, PNG, JPEG, TXT ou CSV; até 10 MB.</p>
                  <div className="space-y-1">
                    <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">Arquivo</label>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.txt,.csv"
                      onChange={(event) => setPortalDocumentFile(event.target.files?.[0] ?? null)}
                      className="w-full rounded-2xl border-2 border-dashed border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm transition-all duration-200 hover:border-gray-400 focus:border-accent-600 focus:ring-4 focus:ring-accent-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:border-gray-500 dark:focus:border-accent-500 dark:focus:ring-accent-900/40"
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button
                      onClick={() => void handlePortalDocumentUpload()}
                      loading={portalDocumentLoading}
                      disabled={!portalDocumentFile}
                    >
                      Enviar documento
                    </Button>
                  </div>
                </div>
              )}
              <div className="space-y-3">
                {snapshot.documents.map((document) => (
                  <div
                    key={document.id}
                    className="rounded-xl bg-gray-50 px-3 py-2 text-sm dark:bg-gray-900/60"
                  >
                    {document.fileUrl.startsWith('/api/v1/platform/documents/') ? (
                      <button type="button" className="block text-left hover:text-accent-700" onClick={() => void api.platform.downloadLocalDocument(document.id, document.fileName).catch((error) => showError('Falha ao baixar', error instanceof Error ? error.message : 'Arquivo indisponível'))}>
                        <span className="font-medium text-gray-900 dark:text-white">{document.title}</span><span className="block text-gray-500 dark:text-gray-400">{document.category} • v{document.versionNumber} • Baixar</span>
                      </button>
                    ) : (
                      <a href={document.fileUrl} target="_blank" rel="noreferrer" className="block transition hover:text-accent-700 dark:hover:text-accent-300">
                        <p className="font-medium text-gray-900 dark:text-white">{document.title}</p><p className="text-gray-500 dark:text-gray-400">{document.category} • v{document.versionNumber}</p>
                      </a>
                    )}
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      Interno: {document.approvalStatus} • Cliente: {document.clientApprovalStatus === 'approved' ? (document.clientApprovalVerified ? 'aceito' : 'aceite anterior não verificado; solicite revisão ao gestor') : 'pendente'}
                    </p>
                    {document.clientApprovedAt && (
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Aprovação registrada em {new Date(document.clientApprovedAt).toLocaleDateString('pt-BR')}
                      </p>
                    )}
                    {snapshot.permissions.canApproveDocuments &&
                      document.approvalStatus === 'approved' &&
                      document.clientApprovalStatus !== 'approved' && (
                        <div className="mt-3 flex justify-end">
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={busyDocumentApprovalId === document.id}
                            onClick={() => void handleApproveDocument(document.id)}
                          >
                            Aprovar documento
                          </Button>
                        </div>
                      )}
                  </div>
                ))}
                {snapshot.documents.length === 0 && (
                  <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum documento compartilhado até agora.</p>
                )}
              </div>
            </Card>
          </div>

          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="mb-4 flex items-center gap-2">
              <Eye size={18} className="text-accent-600 dark:text-accent-300" />
              <h3 className="font-semibold text-gray-900 dark:text-white">Checklist compartilhado</h3>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {snapshot.checklist.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl border px-4 py-3 text-sm ${
                    item.isCompleted
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/10 dark:text-emerald-300'
                      : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-900/10 dark:text-amber-300'
                  }`}
                >
                  <p className="font-medium">{item.title}</p>
                  {item.description && <p className="mt-1 text-xs opacity-80">{item.description}</p>}
                  {item.completedAt && (
                    <p className="mt-2 text-xs opacity-80">
                      Concluído em {new Date(item.completedAt).toLocaleDateString('pt-BR')}
                    </p>
                  )}
                  {isClientRole &&
                    snapshot.permissions.canCompleteChecklist &&
                    !item.isCompleted && (
                      <div className="mt-3 flex justify-end">
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={busyChecklistItemId === item.id}
                          onClick={() => void handleCompleteChecklistItem(item.id)}
                        >
                          Marcar como concluído
                        </Button>
                      </div>
                    )}
                </div>
              ))}
            </div>
          </Card>

          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="mb-4 flex items-center gap-2">
              <MessageSquare size={18} className="text-accent-600 dark:text-accent-300" />
              <h3 className="font-semibold text-gray-900 dark:text-white">Mensagens do portal</h3>
            </div>

            {snapshot.permissions.canComment && (
              <div className="mb-5 space-y-3 rounded-2xl bg-gray-50 p-4 dark:bg-gray-900/60">
                <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Nova mensagem
                </label>
                <textarea
                  rows={4}
                  value={commentText}
                  onChange={(event) => setCommentText(event.target.value)}
                  className="w-full rounded-2xl border-2 border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm transition-all duration-200 hover:border-gray-400 focus:border-accent-600 focus:ring-4 focus:ring-accent-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:border-gray-500 dark:focus:border-accent-500 dark:focus:ring-accent-900/40"
                  placeholder={isClientRole ? 'Compartilhe uma dúvida, confirmação ou pendência com a equipe.' : 'Publique uma atualização visível ao cliente.'}
                />
                <div className="flex justify-end">
                  <Button onClick={() => void handleCommentSubmit()} loading={commentLoading} disabled={!commentText.trim()}>
                    Publicar mensagem
                  </Button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {snapshot.comments.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma mensagem publicada no portal até agora.</p>
              ) : (
                snapshot.comments.map((comment) => (
                  <div key={comment.id} className="rounded-2xl bg-gray-50 px-4 py-3 dark:bg-gray-900/60">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{comment.authorName || 'Portal'}</p>
                        <p className="mt-1 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                          {comment.authorRole} • {new Date(comment.createdAt).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">{comment.content}</p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
