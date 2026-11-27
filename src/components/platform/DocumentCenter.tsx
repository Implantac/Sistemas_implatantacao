import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, FileText, Trash2, Upload } from 'lucide-react';
import type { ClientAccount, ProjectDocument, DocumentAcceptanceEvent } from '../../types';
import { api } from '../../services/api';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';
import { DocumentGovernancePanel } from './DocumentGovernancePanel';
import { useTenantAccess } from '../../hooks/useTenantAccess';

export const DocumentCenter: React.FC = () => (
  <PlatformGuard
    title="Documentação"
    description="Centralize documentos de implantação por cliente, projeto e fase com controle de visibilidade para o portal."
  >
    {({ organizationId }) => <DocumentCenterContent organizationId={organizationId} />}
  </PlatformGuard>
);

export const DocumentCenterContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const { projects } = useData();
  const { hasPermission, role, loading: loadingPermissions } = useTenantAccess();
  const canWrite = !loadingPermissions && hasPermission('documents:write');
  const canApprove = !loadingPermissions && hasPermission('documents:approve');
  const canDelete = !loadingPermissions && hasPermission('documents:delete');
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [phaseOptions, setPhaseOptions] = useState<Array<{value: string; label: string}>>([]);
  const [phaseState, setPhaseState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [phaseAttempt, setPhaseAttempt] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [historyDocumentId, setHistoryDocumentId] = useState<string | null>(null);
  const historyRequest = useRef(0);
  const [history, setHistory] = useState<DocumentAcceptanceEvent[] | null>(null);
  const [reviewDocumentId, setReviewDocumentId] = useState<string | null>(null);
  const [reviewReason, setReviewReason] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [replacingDocumentId, setReplacingDocumentId] = useState<string | null>(null);
  const [form, setForm] = useState({
    clientId: '',
    projectId: '',
    projectPhaseId: '',
    title: '',
    category: 'geral',
    isClientVisible: true,
  });

  const projectOptions = useMemo(
    () => projects.map((project) => ({ value: project.id, label: project.name })),
    [projects]
  );

  useEffect(() => {
    let current = true;
    setPhaseOptions([]);
    if (!form.projectId) { setPhaseState('idle'); return () => { current = false; }; }
    setPhaseState('loading');
    void api.platform.getProjectWorkspace(form.projectId).then(workspace => {
      if (!workspace || workspace.project?.id !== form.projectId || !Array.isArray(workspace.phases) ||
          workspace.phases.some(phase => !phase || typeof phase.id !== 'string' || typeof phase.name !== 'string')) throw new Error('Resposta de fases inválida');
      if (current) { setPhaseOptions(workspace.phases.map(phase => ({value: phase.id, label: phase.name}))); setPhaseState('ready'); }
    }).catch(() => { if (current) setPhaseState('error'); });
    return () => { current = false; };
  }, [form.projectId, organizationId, phaseAttempt]);

  const clientOptions = useMemo(
    () => clients.map((client) => ({ value: client.id, label: client.company })),
    [clients]
  );

  const loadData = async () => {
    try {
      setLoading(true);
      const [clientRows, documentRows] = await Promise.all([
        api.platform.getClients(organizationId),
        api.platform.getDocuments(organizationId),
      ]);
      setClients(clientRows);
      setDocuments(documentRows);
    } catch (error) {
      console.error('Error loading platform documents:', error);
      showError('Falha ao carregar documentos', 'Não foi possível buscar a documentação do tenant.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    historyRequest.current++; setHistoryDocumentId(null); setHistory(null); setReviewDocumentId(null); setReviewReason('');
    void loadData();
  }, [organizationId]);

  const handleCreate = async () => {
    if (form.projectId && phaseState !== 'ready') {
      showError('Fases indisponíveis', 'Recarregue as fases antes de enviar o documento.');
      return;
    }
    if (role === 'consultor' && !form.projectId) {
      showError('Projeto obrigatório', 'Selecione um projeto atribuído para enviar documentos.');
      return;
    }
    if (!selectedFile) {
      showError('Arquivo obrigatório', 'Selecione um arquivo para upload.');
      return;
    }

    try {
      setSaving(true);
      const created = await api.platform.uploadDocument({
        organizationId,
        file: selectedFile,
        clientId: form.clientId || undefined,
        projectId: form.projectId || undefined,
        projectPhaseId: form.projectPhaseId || undefined,
        previousDocumentId: replacingDocumentId || undefined,
        title: form.title.trim() || selectedFile.name,
        category: form.category.trim(),
        isClientVisible: form.isClientVisible,
      });
      setDocuments((current) => [created, ...current]);
      setForm({
        clientId: '',
        projectId: '',
        projectPhaseId: '',
        title: '',
        category: 'geral',
        isClientVisible: true,
      });
      setSelectedFile(null);
      setReplacingDocumentId(null);
      showSuccess('Documento enviado', 'O arquivo foi carregado e vinculado ao tenant.');
    } catch (error) {
      console.error('Error uploading document:', error);
      showError('Falha ao enviar documento', error instanceof Error ? error.message : 'Não foi possível concluir o upload do documento.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleClientVisible = async (document: ProjectDocument) => {
    try {
      const updated = await api.platform.updateDocument(document.id, {
        isClientVisible: !document.isClientVisible,
      });
      setDocuments((current) => current.map((item) => (item.id === document.id ? { ...item, ...updated } : item)));
    } catch (error) {
      console.error('Error updating document visibility:', error);
      showError('Falha ao atualizar documento', error instanceof Error ? error.message : 'Não foi possível alterar a visibilidade do documento.');
    }
  };

  const handleDelete = async (documentId: string) => {
    try {
      await api.platform.deleteDocument(documentId);
      setDocuments((current) => current.filter((item) => item.id !== documentId));
      showSuccess('Documento removido', 'O documento foi excluído do tenant.');
    } catch (error) {
      console.error('Error deleting document:', error);
      showError('Falha ao excluir documento', error instanceof Error ? error.message : 'Não foi possível excluir o documento.');
    }
  };

  const handleApprovalChange = async (document: ProjectDocument, approvalStatus: ProjectDocument['approvalStatus']) => {
    try {
      const updated = await api.platform.updateDocumentApproval(document.id, approvalStatus);
      setDocuments((current) => current.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)));
      showSuccess(
        approvalStatus === 'approved' ? 'Documento aprovado' : 'Documento rejeitado',
        'O status de aprovação foi atualizado.'
      );
    } catch (error) {
      console.error('Error updating document approval:', error);
      showError('Falha ao aprovar documento', error instanceof Error ? error.message : 'Não foi possível atualizar o status do documento.');
    }
  };

  const handleHistory = async (documentId: string) => {
    const requestId = ++historyRequest.current;
    if (historyDocumentId === documentId) { setHistoryDocumentId(null); setHistory(null); return; }
    setHistoryDocumentId(documentId); setHistory(null);
    try { const events = await api.platform.getDocumentAcceptanceHistory(documentId); if (historyRequest.current === requestId) setHistory(events); }
    catch (error) { if (historyRequest.current === requestId) { setHistoryDocumentId(null); showError('Falha ao consultar histórico', error instanceof Error ? error.message : 'Histórico indisponível'); } }
  };

  const handleReview = async (documentId: string) => {
    const reason = reviewReason.trim();
    if (reason.length < 10 || reason.length > 1000) { showError('Justificativa inválida', 'Informe entre 10 e 1000 caracteres.'); return; }
    try {
      setReviewBusy(true);
      await api.platform.requestDocumentReview(documentId, reason);
      setReviewDocumentId(null); setReviewReason(''); historyRequest.current++; setHistoryDocumentId(null); setHistory(null);
      await loadData();
      showSuccess('Revisão solicitada', 'O aceite anterior foi preservado no histórico. São necessárias nova aprovação interna e novo aceite do cliente.');
    } catch (error) { showError('Falha ao solicitar revisão', error instanceof Error ? error.message : 'Não foi possível revisar o documento.'); }
    finally { setReviewBusy(false); }
  };

  return (
    <div className="space-y-6">
      {role === 'consultor' && <p className="text-sm text-gray-600 dark:text-gray-300">A central mostra somente documentos de projetos atribuídos; documentos gerais ficam disponíveis para gestores e administradores.</p>}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Documentação</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-300">
          Registre links, manuais, materiais de treinamento e artefatos de implantação por fase.
        </p>
      </div>

      <DocumentGovernancePanel organizationId={organizationId} />

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Biblioteca do tenant</h2>
            <Button variant="ghost" onClick={() => void loadData()} loading={loading}>
              Recarregar
            </Button>
          </div>

          <div className="space-y-3">
            {documents.length === 0 && !loading ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum documento cadastrado.</p>
            ) : (
              documents.map((document) => (
                <div
                  key={document.id}
                  className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/60"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">{document.title}</p>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                        {document.category} • {document.fileName}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (document.fileUrl.startsWith('/api/v1/platform/documents/')) {
                            void api.platform.downloadLocalDocument(document.id, document.fileName).catch((error) => showError('Falha ao baixar', error instanceof Error ? error.message : 'Arquivo indisponível'));
                          } else { window.open(document.fileUrl, '_blank', 'noopener,noreferrer'); }
                        }}
                        className="rounded-lg p-2 text-accent-600 hover:bg-accent-50 dark:hover:bg-accent-900/20"
                      >
                        <FileText size={16} />
                      </button>
                      <button
                        type="button"
                        disabled
                        title="Versionamento indisponível até a configuração de armazenamento seguro"
                        onClick={() => {
                          setReplacingDocumentId(document.id);
                          setForm((current) => ({
                            ...current,
                            clientId: document.clientId || '',
                            projectId: document.projectId || '',
                            projectPhaseId: document.projectPhaseId || '',
                            title: document.title,
                            category: document.category,
                            isClientVisible: document.isClientVisible,
                          }));
                        }}
                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                      >
                        <Upload size={16} />
                      </button>
                      <button
                        type="button"
                        disabled={!canDelete || document.clientApprovalStatus === 'approved' || document.fileUrl.startsWith('/api/v1/platform/documents/')}
                        title={document.fileUrl.startsWith('/api/v1/platform/documents/') ? 'Exclusão de arquivos locais indisponível' : !canDelete ? 'Sem permissão para excluir' : 'Excluir documento'}
                        onClick={() => void handleDelete(document.id)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      Versão {document.versionNumber}
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {document.projectId ? 'Vinculado a projeto' : 'Documento geral'}
                    </span>
                    {document.projectPhaseId && (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        Vinculado a fase
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={!canWrite || document.clientApprovalStatus === 'approved'}
                      title={!canWrite ? 'Sem permissão para alterar' : 'Alterar visibilidade'}
                      onClick={() => void handleToggleClientVisible(document)}
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                        document.isClientVisible
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                      }`}
                    >
                      <Eye size={12} />
                      {document.isClientVisible ? 'Visível no portal' : 'Interno'}
                    </button>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      document.approvalStatus === 'approved'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                        : document.approvalStatus === 'rejected'
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                    }`}>
                      {document.approvalStatus === 'approved'
                        ? 'Aprovado'
                        : document.approvalStatus === 'rejected'
                          ? 'Rejeitado'
                          : 'Pendente'}
                    </span>
                    <button
                      type="button"
                      disabled={!canApprove || document.clientApprovalStatus === 'approved'}
                      title={!canApprove ? 'Aprovação restrita a gestores e administradores' : 'Aprovar'}
                      onClick={() => void handleApprovalChange(document, 'approved')}
                      className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                    >
                      Aprovar
                    </button>
                    <button
                      type="button"
                      disabled={!canApprove || document.clientApprovalStatus === 'approved'}
                      title={!canApprove ? 'Aprovação restrita a gestores e administradores' : 'Rejeitar'}
                      onClick={() => void handleApprovalChange(document, 'rejected')}
                      className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-300"
                    >
                      Rejeitar
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">
                    Aceite do cliente: {document.clientApprovalStatus === 'approved' ? (document.clientApprovalVerified ? 'registrado' : 'anterior não verificado') : 'pendente'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs">
                    <button type="button" className="text-blue-700 underline" onClick={() => void handleHistory(document.id)}>Histórico de aceite</button>
                    {canApprove && document.clientApprovalStatus === 'approved' && <button type="button" className="text-amber-700 underline" onClick={() => { setReviewDocumentId(document.id); setReviewReason(''); }}>Solicitar revisão</button>}
                  </div>
                  {reviewDocumentId === document.id && <div className="mt-3 space-y-2 rounded-lg border border-amber-300 p-3">
                    <p className="text-xs text-gray-700 dark:text-gray-300">A revisão invalida o aceite atual e a aprovação interna. Se a fase estiver aceita, reabra a fase antes.</p>
                    <label htmlFor={`review-${document.id}`} className="block text-sm">Justificativa (10 a 1000 caracteres)</label>
                    <textarea id={`review-${document.id}`} maxLength={1000} value={reviewReason} onChange={(event) => setReviewReason(event.target.value)} className="w-full rounded border p-2 text-gray-900" />
                    <Button size="sm" loading={reviewBusy} onClick={() => void handleReview(document.id)}>Confirmar revisão</Button>{' '}
                    <Button size="sm" variant="ghost" disabled={reviewBusy} onClick={() => setReviewDocumentId(null)}>Cancelar</Button>
                  </div>}
                  {historyDocumentId === document.id && <div className="mt-3 space-y-2 rounded-lg border p-3 text-xs text-gray-700 dark:text-gray-300">
                    {history === null ? 'Carregando histórico...' : history.length === 0 ? 'Nenhum evento registrado. Aceites anteriores podem não ter histórico.' : history.map((event) => <div key={event.id}>
                      <strong>{event.eventType === 'client_accepted' ? 'Aceite do cliente' : 'Revisão solicitada'}</strong> • {new Date(event.createdAt).toLocaleString('pt-BR')} • {event.actorName || event.actorId}
                      {event.reason && <p>Justificativa: {event.reason}</p>}
                      <p>Documento no evento: {event.snapshot.title || 'Não informado'}</p>
                      {event.snapshot.contentSha256 && <p className="break-all">SHA-256: {event.snapshot.contentSha256}</p>}
                      {event.snapshot.note && <p>{event.snapshot.note}</p>}
                    </div>)}
                  </div>}
                  {document.previousDocumentId && (
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      Substitui uma versão anterior deste documento.
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Novo documento</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Armazenamento privado local de teste. Arquivos PDF, PNG, JPEG, TXT ou CSV, até 10 MB; versionamento ainda indisponível.
            </p>
            {replacingDocumentId && (
              <p className="mt-2 text-sm font-medium text-blue-700 dark:text-blue-300">
                Nova versão: o próximo upload substituirá um documento existente.
              </p>
            )}
          </div>

          <fieldset className="space-y-4" disabled={!canWrite}>
            <Select label="Cliente" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} options={clientOptions} placeholder="Selecione um cliente" />
            <Select label="Projeto" value={form.projectId} onChange={(e) => { setPhaseState(e.target.value ? 'loading' : 'idle'); setPhaseOptions([]); setForm({ ...form, projectId: e.target.value, projectPhaseId: '' }); }} options={projectOptions} placeholder="Selecione um projeto" />
            <Select label="Fase do projeto" value={form.projectPhaseId} onChange={(e) => setForm({ ...form, projectPhaseId: e.target.value })} options={phaseOptions} placeholder="Selecione uma fase" disabled={!form.projectId || phaseState !== 'ready'} />
            {phaseState === 'loading' && <p role="status" className="text-sm">Carregando fases do projeto...</p>}
            {phaseState === 'error' && <p role="alert" className="text-sm text-red-700">Não foi possível carregar as fases. <button type="button" className="underline" onClick={() => setPhaseAttempt(n => n + 1)}>Tentar novamente</button></p>}
            {phaseState === 'ready' && phaseOptions.length === 0 && <p className="text-sm">Este projeto não possui fases nesta consulta.</p>}
            <Input label="Título" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Input label="Categoria" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <div className="space-y-2 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 p-4 dark:border-gray-600 dark:bg-gray-900/40">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                <Upload size={16} />
                <span>Arquivo</span>
              </div>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.txt,.csv"
                onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
                className="block w-full text-sm text-gray-700 file:mr-4 file:rounded-xl file:border-0 file:bg-accent-600 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-accent-700 dark:text-gray-200"
              />
              {selectedFile && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {selectedFile.name} • {selectedFile.type || 'tipo não informado'} • {selectedFile.size} bytes
                </p>
              )}
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={form.isClientVisible}
                onChange={(e) => setForm({ ...form, isClientVisible: e.target.checked })}
                className="h-4 w-4 rounded border-gray-300 text-accent-600 focus:ring-accent-500"
              />
              Exibir no portal do cliente
            </label>
            <Button onClick={() => void handleCreate()} loading={saving}>
              {replacingDocumentId ? 'Enviar nova versão' : 'Enviar documento'}
            </Button>
            {replacingDocumentId && (
              <Button variant="ghost" onClick={() => setReplacingDocumentId(null)}>
                Cancelar versionamento
              </Button>
            )}
          </fieldset>
          {!canWrite && !loadingPermissions && <p className="mt-3 text-sm text-gray-500">Seu perfil não permite enviar ou alterar documentos.</p>}
        </Card>
      </div>
    </div>
  );
};
