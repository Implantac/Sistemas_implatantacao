import React, { useEffect, useMemo, useState } from 'react';
import { Clock3, FileClock } from 'lucide-react';
import type { ClientAccount, TimeLogEntry, TimeLogInsights } from '../../types';
import { api } from '../../services/api';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';

export const TimeLogsPanel: React.FC = () => (
  <PlatformGuard
    title="Controle de Horas"
    description="Registre esforço por consultor, cliente, projeto e tipo de atividade para medir rentabilidade e capacidade."
  >
    {({ organizationId }) => <TimeLogsPanelContent organizationId={organizationId} />}
  </PlatformGuard>
);

const TimeLogsPanelContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const { projects, tasks, users } = useData();
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [entries, setEntries] = useState<TimeLogEntry[]>([]);
  const [insights, setInsights] = useState<TimeLogInsights | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyApprovalId, setBusyApprovalId] = useState<string | null>(null);
  const [form, setForm] = useState({
    clientId: '',
    projectId: '',
    projectPhaseId: '',
    consultantId: '',
    taskId: '',
    activityType: 'implantacao' as TimeLogEntry['activityType'],
    workDate: new Date().toISOString().slice(0, 10),
    hours: 1,
    description: '',
    billable: true,
  });

  const consultantOptions = useMemo(
    () =>
      users
        .filter((user) => ['consultant', 'project_manager', 'admin_saas'].includes(user.role))
        .map((user) => ({ value: user.id, label: user.name })),
    [users]
  );

  const projectOptions = useMemo(
    () => projects.map((project) => ({ value: project.id, label: project.name })),
    [projects]
  );

  const taskOptions = useMemo(
    () =>
      tasks
        .filter((task) => !form.projectId || task.projectId === form.projectId)
        .map((task) => ({ value: task.id, label: task.title })),
    [form.projectId, tasks]
  );

  const phaseOptions = useMemo(() => {
    const project = projects.find((item) => item.id === form.projectId);
    return (project?.phases ?? []).map((phase) => ({ value: phase.id, label: phase.name }));
  }, [form.projectId, projects]);

  const clientOptions = useMemo(
    () => clients.map((client) => ({ value: client.id, label: client.company })),
    [clients]
  );

  const loadData = async () => {
    try {
      setLoading(true);
      const [timeLogData, clientData, insightData] = await Promise.all([
        api.platform.getTimeLogs(organizationId),
        api.platform.getClients(organizationId),
        api.platform.getTimeLogInsights(organizationId),
      ]);
      setEntries(timeLogData);
      setClients(clientData);
      setInsights(insightData);
      setSelectedProjectId((current) => {
        if (current === 'all') {
          return insightData.projects[0]?.projectId ?? 'all';
        }

        return insightData.projects.some((project) => project.projectId === current)
          ? current
          : (insightData.projects[0]?.projectId ?? 'all');
      });
    } catch (error) {
      console.error('Error loading time logs:', error);
      showError('Falha ao carregar horas', 'Não foi possível buscar os apontamentos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [organizationId]);

  const totalHours = entries.reduce((sum, entry) => sum + entry.hours, 0);
  const approvedHours = entries
    .filter((entry) => entry.approvalStatus === 'approved')
    .reduce((sum, entry) => sum + entry.hours, 0);
  const billableHours = entries
    .filter((entry) => entry.billable)
    .reduce((sum, entry) => sum + entry.hours, 0);
  const selectedProjectSummary =
    insights?.projects.find((project) => project.projectId === selectedProjectId) ?? null;
  const selectedProjectPhases = useMemo(
    () =>
      (insights?.phases ?? []).filter((phase) =>
        selectedProjectId === 'all' ? true : phase.projectId === selectedProjectId
      ),
    [insights, selectedProjectId]
  );
  const topVarianceProjects = useMemo(
    () =>
      [...(insights?.projects ?? [])]
        .sort((left, right) => Math.abs(right.varianceHours) - Math.abs(left.varianceHours))
        .slice(0, 5),
    [insights]
  );
  const totalVarianceHours = insights?.totalVarianceHours ?? 0;

  const handleSubmit = async () => {
    if (!form.workDate || !form.hours) {
      showError('Lançamento incompleto', 'Informe data e quantidade de horas.');
      return;
    }

    try {
      setSaving(true);
      await api.platform.createTimeLog({
        organizationId,
        clientId: form.clientId || undefined,
        projectId: form.projectId || undefined,
        projectPhaseId: form.projectPhaseId || undefined,
        consultantId: form.consultantId || undefined,
        taskId: form.taskId || undefined,
        activityType: form.activityType,
        workDate: form.workDate,
        hours: Number(form.hours),
        description: form.description || undefined,
        billable: form.billable,
      });
      await loadData();
      showSuccess('Horas registradas', 'O apontamento foi salvo com sucesso.');
    } catch (error) {
      console.error('Error creating time log:', error);
      showError('Falha ao registrar horas', 'Não foi possível salvar o apontamento.');
    } finally {
      setSaving(false);
    }
  };

  const handleApproval = async (entryId: string, approvalStatus: TimeLogEntry['approvalStatus']) => {
    try {
      setBusyApprovalId(entryId);
      await api.platform.updateTimeLogApproval(entryId, approvalStatus);
      await loadData();
      showSuccess('Aprovação atualizada', 'O status do apontamento foi atualizado.');
    } catch (error) {
      console.error('Error updating time log approval:', error);
      showError('Falha ao aprovar horas', 'Não foi possível atualizar o status do apontamento.');
    } finally {
      setBusyApprovalId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Horas</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-300">
            Controle operacional para implantação, treinamento, suporte e customização.
          </p>
        </div>
        <Card className="bg-accent-50 dark:bg-accent-900/10">
          <p className="text-sm text-gray-600 dark:text-gray-300">Horas lançadas no tenant</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalHours.toFixed(1)} h</p>
        </Card>
        <Card className="bg-emerald-50 dark:bg-emerald-900/10">
          <p className="text-sm text-gray-600 dark:text-gray-300">Horas aprovadas</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{approvedHours.toFixed(1)} h</p>
        </Card>
        <Card className="bg-blue-50 dark:bg-blue-900/10">
          <p className="text-sm text-gray-600 dark:text-gray-300">Horas faturáveis</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{billableHours.toFixed(1)} h</p>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <p className="text-sm text-gray-600 dark:text-gray-300">Previsto no portfólio</p>
          <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {(insights?.totalEstimatedHours ?? 0).toFixed(1)} h
          </p>
        </Card>
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <p className="text-sm text-gray-600 dark:text-gray-300">Realizado</p>
          <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {(insights?.totalActualHours ?? totalHours).toFixed(1)} h
          </p>
        </Card>
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <p className="text-sm text-gray-600 dark:text-gray-300">Aprovado</p>
          <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {(insights?.totalApprovedHours ?? approvedHours).toFixed(1)} h
          </p>
        </Card>
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <p className="text-sm text-gray-600 dark:text-gray-300">Saldo remanescente</p>
          <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {(insights?.totalRemainingHours ?? 0).toFixed(1)} h
          </p>
        </Card>
        <Card
          className={`border ${
            totalVarianceHours > 0
              ? 'border-red-200 bg-red-50/80 dark:border-red-900/40 dark:bg-red-950/20'
              : 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/40 dark:bg-emerald-950/20'
          }`}
        >
          <p className="text-sm text-gray-600 dark:text-gray-300">Desvio previsto x realizado</p>
          <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {totalVarianceHours > 0 ? '+' : ''}
            {totalVarianceHours.toFixed(1)} h
          </p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Previsto x realizado</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                Compare esforço estimado das tarefas com horas registradas por projeto e fase.
              </p>
            </div>
            <Select
              label="Projeto em foco"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              options={[
                { value: 'all', label: 'Todos os projetos' },
                ...((insights?.projects ?? []).map((project) => ({
                  value: project.projectId,
                  label: project.projectName,
                }))),
              ]}
              placeholder="Selecione um projeto"
            />
          </div>

          {selectedProjectSummary ? (
            <div className="grid gap-4 md:grid-cols-4">
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-900/60">
                <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Projeto</p>
                <p className="mt-2 text-base font-semibold text-gray-900 dark:text-white">
                  {selectedProjectSummary.projectName}
                </p>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  Go Live {selectedProjectSummary.forecastDate || 'sem previsão'}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-900/60">
                <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Capacidade</p>
                <p className="mt-2 text-base font-semibold text-gray-900 dark:text-white">
                  {selectedProjectSummary.estimatedHours.toFixed(1)} h previstas
                </p>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  {selectedProjectSummary.remainingHours.toFixed(1)} h restantes
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-900/60">
                <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Execução</p>
                <p className="mt-2 text-base font-semibold text-gray-900 dark:text-white">
                  {selectedProjectSummary.actualHours.toFixed(1)} h realizadas
                </p>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  {selectedProjectSummary.utilizationPercent}% do previsto
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-900/60">
                <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Comercial</p>
                <p className="mt-2 text-base font-semibold text-gray-900 dark:text-white">
                  {selectedProjectSummary.billableHours.toFixed(1)} h faturáveis
                </p>
                <p
                  className={`mt-1 text-sm ${
                    selectedProjectSummary.varianceHours > 0
                      ? 'text-red-600 dark:text-red-300'
                      : 'text-emerald-600 dark:text-emerald-300'
                  }`}
                >
                  Desvio {selectedProjectSummary.varianceHours > 0 ? '+' : ''}
                  {selectedProjectSummary.varianceHours.toFixed(1)} h
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Ainda não existem projetos com capacidade prevista para consolidar.
            </p>
          )}

          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Fases do projeto
              </h3>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {selectedProjectPhases.length} fase(s) no recorte
              </span>
            </div>
            {selectedProjectPhases.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Selecione um projeto com fases vinculadas para visualizar a decomposição.
              </p>
            ) : (
              selectedProjectPhases.map((phase) => (
                <div
                  key={phase.projectPhaseId}
                  className="rounded-2xl border border-gray-200/70 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/60"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {phase.phaseOrder}. {phase.phaseName}
                      </p>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{phase.projectName}</p>
                    </div>
                    <div
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        phase.varianceHours > 0
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                      }`}
                    >
                      {phase.varianceHours > 0 ? 'Acima do previsto' : 'Dentro do previsto'}
                    </div>
                  </div>
                  <div className="mt-3 grid gap-3 md:grid-cols-5">
                    <div className="rounded-xl bg-white px-3 py-2 dark:bg-gray-800">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Previsto</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{phase.estimatedHours.toFixed(1)} h</p>
                    </div>
                    <div className="rounded-xl bg-white px-3 py-2 dark:bg-gray-800">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Realizado</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{phase.actualHours.toFixed(1)} h</p>
                    </div>
                    <div className="rounded-xl bg-white px-3 py-2 dark:bg-gray-800">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Aprovado</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{phase.approvedHours.toFixed(1)} h</p>
                    </div>
                    <div className="rounded-xl bg-white px-3 py-2 dark:bg-gray-800">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Faturável</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{phase.billableHours.toFixed(1)} h</p>
                    </div>
                    <div className="rounded-xl bg-white px-3 py-2 dark:bg-gray-800">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Desvio</p>
                      <p
                        className={`font-semibold ${
                          phase.varianceHours > 0 ? 'text-red-600 dark:text-red-300' : 'text-emerald-600 dark:text-emerald-300'
                        }`}
                      >
                        {phase.varianceHours > 0 ? '+' : ''}
                        {phase.varianceHours.toFixed(1)} h
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Projetos com maior desvio</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Priorize iniciativas que já consumiram mais horas do que o estimado.
            </p>
          </div>

          <div className="space-y-3">
            {topVarianceProjects.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Sem dados de capacidade para priorização.</p>
            ) : (
              topVarianceProjects.map((project) => (
                <button
                  key={project.projectId}
                  type="button"
                  onClick={() => setSelectedProjectId(project.projectId)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    selectedProjectId === project.projectId
                      ? 'border-accent-300 bg-accent-50 dark:border-accent-700 dark:bg-accent-900/20'
                      : 'border-gray-200/70 bg-gray-50 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900/60 dark:hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">{project.projectName}</p>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                        {project.actualHours.toFixed(1)} h realizadas de {project.estimatedHours.toFixed(1)} h previstas
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        project.varianceHours > 0
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                      }`}
                    >
                      {project.varianceHours > 0 ? '+' : ''}
                      {project.varianceHours.toFixed(1)} h
                    </span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                    <div
                      className={`h-full rounded-full ${
                        project.utilizationPercent > 100 ? 'bg-red-500' : 'bg-accent-500'
                      }`}
                      style={{ width: `${Math.min(project.utilizationPercent, 100)}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{project.utilizationPercent}% do previsto</span>
                    <span>{project.billableHours.toFixed(1)} h faturáveis</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Últimos apontamentos</h2>
            <Button variant="ghost" onClick={() => void loadData()} loading={loading}>
              Recarregar
            </Button>
          </div>

          <div className="space-y-3">
            {entries.length === 0 && !loading ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum apontamento encontrado.</p>
            ) : (
              entries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-gray-200/70 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/60"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">{entry.activityType}</p>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{entry.workDate}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                        {entry.hours.toFixed(1)} h
                      </span>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        entry.approvalStatus === 'approved'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                          : entry.approvalStatus === 'rejected'
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                      }`}>
                        {entry.approvalStatus}
                      </span>
                    </div>
                  </div>
                  {entry.description && (
                    <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">{entry.description}</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    {entry.billable && <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800">Faturável</span>}
                    {entry.projectPhaseId && <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800">Vinculado a fase</span>}
                    {entry.taskId && <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800">Vinculado a tarefa</span>}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={busyApprovalId === entry.id}
                      onClick={() => void handleApproval(entry.id, 'approved')}
                    >
                      Aprovar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={busyApprovalId === entry.id}
                      onClick={() => void handleApproval(entry.id, 'rejected')}
                    >
                      Rejeitar
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Novo apontamento</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Mantenha esforço consultivo, treinamento e suporte conciliados com projetos e tarefas.
            </p>
          </div>

          <div className="space-y-4">
            <Select label="Cliente" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} options={clientOptions} placeholder="Selecione um cliente" />
            <Select label="Projeto" value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} options={projectOptions} placeholder="Selecione um projeto" />
            <Select label="Fase do projeto" value={form.projectPhaseId} onChange={(e) => setForm({ ...form, projectPhaseId: e.target.value })} options={phaseOptions} placeholder="Selecione uma fase" />
            <Select label="Consultor" value={form.consultantId} onChange={(e) => setForm({ ...form, consultantId: e.target.value })} options={consultantOptions} placeholder="Selecione um consultor" />
            <Select label="Tarefa" value={form.taskId} onChange={(e) => setForm({ ...form, taskId: e.target.value })} options={taskOptions} placeholder="Selecione uma tarefa" />
            <Select
              label="Tipo de atividade"
              value={form.activityType}
              onChange={(e) => setForm({ ...form, activityType: e.target.value as TimeLogEntry['activityType'] })}
              options={[
                { value: 'implantacao', label: 'Implantação' },
                { value: 'treinamento', label: 'Treinamento' },
                { value: 'suporte', label: 'Suporte' },
                { value: 'customizacao', label: 'Customização' },
              ]}
            />
            <Input label="Data" type="date" value={form.workDate} onChange={(e) => setForm({ ...form, workDate: e.target.value })} icon={FileClock} />
            <Input
              label="Horas"
              type="number"
              step="0.5"
              value={String(form.hours)}
              onChange={(e) => setForm({ ...form, hours: Number(e.target.value || 0) })}
              icon={Clock3}
            />
            <div className="space-y-1">
              <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">Descrição</label>
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-2xl border-2 border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm transition-all duration-200 hover:border-gray-400 focus:border-accent-600 focus:ring-4 focus:ring-accent-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:border-gray-500 dark:focus:border-accent-500 dark:focus:ring-accent-900/40"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={form.billable}
                onChange={(e) => setForm({ ...form, billable: e.target.checked })}
                className="h-4 w-4 rounded border-gray-300 text-accent-600 focus:ring-accent-500"
              />
              Horas faturáveis
            </label>
            <Button onClick={handleSubmit} loading={saving}>
              Salvar apontamento
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
