import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ClipboardCheck, FileWarning, Plus, RefreshCcw, ShieldCheck } from 'lucide-react';
import type { ClientAccount, QualityAction, QualityAudit, QualityGovernanceSnapshot, QualityNonconformity, SoftwareProduct, User } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { PlatformGuard } from '../platform/PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';

const today = () => new Date().toISOString().slice(0, 10);

const auditTypeOptions = [
  { value: 'internal', label: 'Interna' },
  { value: 'external', label: 'Externa' },
  { value: 'process', label: 'Processo' },
  { value: 'client', label: 'Cliente' },
  { value: 'security', label: 'Segurança' },
];

const severityOptions = [
  { value: 'low', label: 'Baixa' },
  { value: 'medium', label: 'Média' },
  { value: 'high', label: 'Alta' },
  { value: 'critical', label: 'Crítica' },
];

const actionTypeOptions = [
  { value: 'corrective', label: 'Corretiva' },
  { value: 'preventive', label: 'Preventiva' },
  { value: 'improvement', label: 'Melhoria' },
];

const ncStatusLabel: Record<QualityNonconformity['status'], string> = {
  open: 'Aberta',
  investigating: 'Investigação',
  action_plan: 'Plano de ação',
  verified: 'Verificada',
  closed: 'Fechada',
  cancelled: 'Cancelada',
};

export const QualityGovernancePanel: React.FC<{ users: User[] }> = ({ users }) => (
  <PlatformGuard title="Qualidade" description="Governança de não conformidades e auditorias">
    {({ organizationId }) => <QualityGovernanceContent organizationId={organizationId} users={users} />}
  </PlatformGuard>
);

const QualityGovernanceContent: React.FC<{ organizationId: string; users: User[] }> = ({ organizationId, users }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<QualityGovernanceSnapshot | null>(null);
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [products, setProducts] = useState<SoftwareProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [auditForm, setAuditForm] = useState({
    title: '',
    scope: '',
    auditType: 'internal' as QualityAudit['auditType'],
    scheduledDate: today(),
    auditorId: '',
  });
  const [ncForm, setNcForm] = useState({
    auditId: '',
    clientId: '',
    productId: '',
    title: '',
    description: '',
    severity: 'medium' as QualityNonconformity['severity'],
    category: 'process',
    responsibleId: '',
    dueDate: today(),
  });
  const [actionForm, setActionForm] = useState({
    nonconformityId: '',
    actionType: 'corrective' as QualityAction['actionType'],
    title: '',
    description: '',
    ownerId: '',
    dueDate: today(),
  });

  const userOptions = useMemo(() => users.map((user) => ({ value: user.id, label: user.name })), [users]);
  const clientOptions = useMemo(() => clients.map((client) => ({ value: client.id, label: client.company })), [clients]);
  const productOptions = useMemo(() => products.map((product) => ({ value: product.id, label: product.name })), [products]);
  const auditOptions = useMemo(() => (snapshot?.audits || []).map((audit) => ({ value: audit.id, label: audit.title })), [snapshot]);
  const ncOptions = useMemo(
    () => (snapshot?.nonconformities || [])
      .filter((item) => !['closed', 'cancelled'].includes(item.status))
      .map((item) => ({ value: item.id, label: item.title })),
    [snapshot]
  );

  const loadData = async () => {
    try {
      setLoading(true);
      const [quality, loadedClients, loadedProducts] = await Promise.all([
        api.platform.getQualityGovernance(organizationId),
        api.platform.getClients(organizationId),
        api.platform.getProducts(organizationId),
      ]);
      setSnapshot(quality);
      setClients(loadedClients);
      setProducts(loadedProducts);
      if (!actionForm.nonconformityId && quality.nonconformities[0]) {
        setActionForm((current) => ({ ...current, nonconformityId: quality.nonconformities[0].id }));
      }
    } catch (error) {
      console.error('Error loading quality governance:', error);
      showError('Falha na qualidade', 'Não foi possível carregar auditorias e não conformidades.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [organizationId]);

  const handleCreateAudit = async () => {
    if (!auditForm.title.trim()) {
      showError('Auditoria obrigatória', 'Informe o título da auditoria.');
      return;
    }
    try {
      setSaving(true);
      await api.platform.createQualityAudit({
        organizationId,
        title: auditForm.title.trim(),
        scope: auditForm.scope.trim() || undefined,
        auditType: auditForm.auditType,
        scheduledDate: auditForm.scheduledDate || undefined,
        auditorId: auditForm.auditorId || undefined,
      });
      setAuditForm({ title: '', scope: '', auditType: 'internal', scheduledDate: today(), auditorId: '' });
      await loadData();
      showSuccess('Auditoria criada', 'A auditoria entrou no calendário de qualidade.');
    } catch (error) {
      console.error('Error creating quality audit:', error);
      showError('Falha ao criar auditoria', 'Não foi possível salvar a auditoria.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateNonconformity = async () => {
    if (!ncForm.title.trim()) {
      showError('NC obrigatória', 'Informe o título da não conformidade.');
      return;
    }
    try {
      setSaving(true);
      await api.platform.createQualityNonconformity({
        organizationId,
        auditId: ncForm.auditId || undefined,
        clientId: ncForm.clientId || undefined,
        productId: ncForm.productId || undefined,
        title: ncForm.title.trim(),
        description: ncForm.description.trim() || undefined,
        severity: ncForm.severity,
        category: ncForm.category.trim() || 'process',
        responsibleId: ncForm.responsibleId || undefined,
        dueDate: ncForm.dueDate || undefined,
      });
      setNcForm({ auditId: '', clientId: '', productId: '', title: '', description: '', severity: 'medium', category: 'process', responsibleId: '', dueDate: today() });
      await loadData();
      showSuccess('Não conformidade aberta', 'A NC foi registrada para investigação.');
    } catch (error) {
      console.error('Error creating nonconformity:', error);
      showError('Falha ao abrir NC', 'Não foi possível registrar a não conformidade.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAction = async () => {
    if (!actionForm.title.trim()) {
      showError('Ação obrigatória', 'Informe o título da ação CAPA.');
      return;
    }
    try {
      setSaving(true);
      await api.platform.createQualityAction({
        organizationId,
        nonconformityId: actionForm.nonconformityId || undefined,
        actionType: actionForm.actionType,
        title: actionForm.title.trim(),
        description: actionForm.description.trim() || undefined,
        ownerId: actionForm.ownerId || undefined,
        dueDate: actionForm.dueDate || undefined,
      });
      setActionForm((current) => ({ ...current, title: '', description: '', ownerId: '', dueDate: today() }));
      await loadData();
      showSuccess('Ação CAPA criada', 'A ação foi adicionada ao plano de qualidade.');
    } catch (error) {
      console.error('Error creating quality action:', error);
      showError('Falha ao criar ação', 'Não foi possível salvar a ação CAPA.');
    } finally {
      setSaving(false);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-72 animate-pulse rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-950 dark:bg-amber-950/20" />;
  }

  if (!snapshot) return null;

  return (
    <Card className="border border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-100 p-3 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
              <ShieldCheck size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                Qualidade e conformidade
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Auditorias, NC e CAPA</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Controle de não conformidades com investigação, ações corretivas/preventivas e verificação de efetividade.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadData()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'NC abertas', value: snapshot.summary.openNonconformities, icon: FileWarning },
          { label: 'Críticas', value: snapshot.summary.criticalNonconformities, icon: AlertTriangle },
          { label: 'CAPA vencidas', value: snapshot.summary.overdueActions, icon: ClipboardCheck },
          { label: 'Auditorias', value: snapshot.summary.auditsInProgress, icon: ShieldCheck },
          { label: 'Concluídas 30d', value: snapshot.summary.completedAudits30d, icon: ClipboardCheck },
          { label: 'Efetividade', value: `${snapshot.summary.effectivenessScore}/100`, icon: ShieldCheck },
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

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
        <section>
          <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Não conformidades</h3>
          <div className="grid gap-3 lg:grid-cols-2">
            {snapshot.nonconformities.slice(0, 8).map((item) => (
              <div key={item.id} className="rounded-lg bg-white p-4 dark:bg-gray-950">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{item.title}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {item.clientName || item.productName || item.auditTitle || 'Geral'} · {item.category}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2 py-1 text-[11px] font-semibold uppercase text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                    {item.severity}
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-gray-600 dark:text-gray-300">{item.description || item.containmentAction || 'Sem descrição.'}</p>
                <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                  {ncStatusLabel[item.status]} · Responsável: {item.responsibleName || 'não definido'}
                </p>
              </div>
            ))}
            {snapshot.nonconformities.length === 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">Nenhuma não conformidade registrada.</p>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
            <h3 className="font-semibold text-gray-900 dark:text-white">Nova auditoria</h3>
            <div className="mt-4 space-y-3">
              <Input label="Título" value={auditForm.title} onChange={(e) => setAuditForm((c) => ({ ...c, title: e.target.value }))} />
              <Input label="Escopo" value={auditForm.scope} onChange={(e) => setAuditForm((c) => ({ ...c, scope: e.target.value }))} />
              <Select label="Tipo" value={auditForm.auditType} onChange={(e) => setAuditForm((c) => ({ ...c, auditType: e.target.value as QualityAudit['auditType'] }))} options={auditTypeOptions} />
              <Input label="Data" type="date" value={auditForm.scheduledDate} onChange={(e) => setAuditForm((c) => ({ ...c, scheduledDate: e.target.value }))} />
              <Select label="Auditor" value={auditForm.auditorId} onChange={(e) => setAuditForm((c) => ({ ...c, auditorId: e.target.value }))} options={userOptions} placeholder="Selecione" />
              <Button onClick={() => void handleCreateAudit()} loading={saving} className="w-full">
                <Plus size={16} />
                Criar auditoria
              </Button>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Abrir NC</h3>
          <div className="mt-4 space-y-3">
            <Input label="Título" value={ncForm.title} onChange={(e) => setNcForm((c) => ({ ...c, title: e.target.value }))} />
            <Select label="Auditoria" value={ncForm.auditId} onChange={(e) => setNcForm((c) => ({ ...c, auditId: e.target.value }))} options={auditOptions} placeholder="Opcional" />
            <Select label="Cliente" value={ncForm.clientId} onChange={(e) => setNcForm((c) => ({ ...c, clientId: e.target.value }))} options={clientOptions} placeholder="Opcional" />
            <Select label="Produto" value={ncForm.productId} onChange={(e) => setNcForm((c) => ({ ...c, productId: e.target.value }))} options={productOptions} placeholder="Opcional" />
            <Select label="Severidade" value={ncForm.severity} onChange={(e) => setNcForm((c) => ({ ...c, severity: e.target.value as QualityNonconformity['severity'] }))} options={severityOptions} />
            <Input label="Categoria" value={ncForm.category} onChange={(e) => setNcForm((c) => ({ ...c, category: e.target.value }))} />
            <Select label="Responsável" value={ncForm.responsibleId} onChange={(e) => setNcForm((c) => ({ ...c, responsibleId: e.target.value }))} options={userOptions} placeholder="Selecione" />
            <Input label="Prazo" type="date" value={ncForm.dueDate} onChange={(e) => setNcForm((c) => ({ ...c, dueDate: e.target.value }))} />
            <Button onClick={() => void handleCreateNonconformity()} loading={saving} variant="warning" className="w-full">
              Abrir não conformidade
            </Button>
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Criar CAPA</h3>
          <div className="mt-4 space-y-3">
            <Select label="Não conformidade" value={actionForm.nonconformityId} onChange={(e) => setActionForm((c) => ({ ...c, nonconformityId: e.target.value }))} options={ncOptions} placeholder="Opcional" />
            <Select label="Tipo" value={actionForm.actionType} onChange={(e) => setActionForm((c) => ({ ...c, actionType: e.target.value as QualityAction['actionType'] }))} options={actionTypeOptions} />
            <Input label="Título" value={actionForm.title} onChange={(e) => setActionForm((c) => ({ ...c, title: e.target.value }))} />
            <Input label="Descrição" value={actionForm.description} onChange={(e) => setActionForm((c) => ({ ...c, description: e.target.value }))} />
            <Select label="Dono" value={actionForm.ownerId} onChange={(e) => setActionForm((c) => ({ ...c, ownerId: e.target.value }))} options={userOptions} placeholder="Selecione" />
            <Input label="Prazo" type="date" value={actionForm.dueDate} onChange={(e) => setActionForm((c) => ({ ...c, dueDate: e.target.value }))} />
            <Button onClick={() => void handleCreateAction()} loading={saving} variant="secondary" className="w-full">
              Criar ação
            </Button>
          </div>
        </section>

        <section className="rounded-lg border border-rose-100 bg-rose-50 p-4 dark:border-rose-900/50 dark:bg-rose-950/20">
          <h3 className="font-semibold text-gray-900 dark:text-white">Riscos e ações</h3>
          <div className="mt-3 space-y-2">
            {[...snapshot.riskRadar, ...snapshot.actionPlan].slice(0, 8).map((item) => (
              <div key={item.title} className="rounded-lg bg-white p-3 dark:bg-gray-950">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{item.title}</p>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  {'description' in item ? item.description : `${item.ownerRole} · ${item.deadline}`}
                </p>
              </div>
            ))}
            {snapshot.riskRadar.length === 0 && snapshot.actionPlan.length === 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">Sem alertas de qualidade no momento.</p>
            )}
          </div>
        </section>
      </div>
    </Card>
  );
};
