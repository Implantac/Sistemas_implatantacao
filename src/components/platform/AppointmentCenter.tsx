import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CalendarClock, Clock3, RefreshCcw, Trash2, UserCheck } from 'lucide-react';
import type { Appointment, ClientAccount } from '../../types';
import { api } from '../../services/api';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';

const createDefaultForm = (): {
  clientId: string;
  projectId: string;
  consultantId: string;
  type: Appointment['type'];
  appointmentDate: string;
  appointmentTime: string;
  durationMinutes: number;
  observations: string;
  status: Appointment['status'];
} => ({
  clientId: '',
  projectId: '',
  consultantId: '',
  type: 'visita',
  appointmentDate: new Date().toISOString().slice(0, 10),
  appointmentTime: '09:00',
  durationMinutes: 60,
  observations: '',
  status: 'scheduled',
});

export const AppointmentCenter: React.FC = () => (
  <PlatformGuard
    title="Agenda de Implantação"
    description="Centralize visitas, treinamentos, reuniões e suporte por consultor, cliente e projeto."
  >
    {({ organizationId }) => <AppointmentCenterContent organizationId={organizationId} />}
  </PlatformGuard>
);

const AppointmentCenterContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess, showInfo } = useToast();
  const { projects, users } = useData();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingAppointmentId, setEditingAppointmentId] = useState<string | null>(null);
  const [deletingAppointmentId, setDeletingAppointmentId] = useState<string | null>(null);
  const [consultantFilter, setConsultantFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | Appointment['status']>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [form, setForm] = useState(createDefaultForm());

  const consultantOptions = useMemo(
    () =>
      users
        .filter((user) => ['consultant', 'project_manager', 'admin_saas'].includes(user.role))
        .map((user) => ({ value: user.id, label: user.name })),
    [users]
  );

  const consultantNameMap = useMemo(
    () => new Map(consultantOptions.map((option) => [option.value, option.label])),
    [consultantOptions]
  );

  const projectOptions = useMemo(
    () => projects.map((project) => ({ value: project.id, label: project.name })),
    [projects]
  );

  const projectNameMap = useMemo(
    () => new Map(projectOptions.map((option) => [option.value, option.label])),
    [projectOptions]
  );

  const clientOptions = useMemo(
    () => clients.map((client) => ({ value: client.id, label: client.company })),
    [clients]
  );

  const clientNameMap = useMemo(
    () => new Map(clientOptions.map((option) => [option.value, option.label])),
    [clientOptions]
  );

  const loadData = async () => {
    try {
      setLoading(true);
      const [appointmentData, clientData] = await Promise.all([
        api.platform.getAppointments(organizationId),
        api.platform.getClients(organizationId),
      ]);
      setAppointments(appointmentData);
      setClients(clientData);
    } catch (error) {
      console.error('Error loading appointments:', error);
      showError('Falha ao carregar agenda', 'Não foi possível carregar compromissos e clientes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [organizationId]);

  const resetForm = () => {
    setForm(createDefaultForm());
    setEditingAppointmentId(null);
  };

  const filteredAppointments = useMemo(
    () =>
      appointments.filter((appointment) => {
        if (consultantFilter !== 'all' && appointment.consultantId !== consultantFilter) {
          return false;
        }

        if (statusFilter !== 'all' && appointment.status !== statusFilter) {
          return false;
        }

        if (dateFilter && appointment.appointmentDate !== dateFilter) {
          return false;
        }

        return true;
      }),
    [appointments, consultantFilter, statusFilter, dateFilter]
  );

  const scheduleSummary = useMemo(() => ({
    total: filteredAppointments.length,
    conflicts: filteredAppointments.filter((appointment) => (appointment.conflictCount ?? 0) > 0).length,
    confirmed: filteredAppointments.filter((appointment) => appointment.status === 'confirmed').length,
    cancelled: filteredAppointments.filter((appointment) => appointment.status === 'cancelled').length,
  }), [filteredAppointments]);

  const handleSubmit = async () => {
    if (!form.type || !form.appointmentDate || !form.appointmentTime) {
      showError('Agenda incompleta', 'Informe tipo, data e hora do compromisso.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        organizationId,
        clientId: form.clientId || undefined,
        projectId: form.projectId || undefined,
        consultantId: form.consultantId || undefined,
        type: form.type,
        appointmentDate: form.appointmentDate,
        appointmentTime: form.appointmentTime,
        durationMinutes: Number(form.durationMinutes),
        observations: form.observations || undefined,
        status: form.status,
      };

      const savedAppointment = editingAppointmentId
        ? await api.platform.updateAppointment(editingAppointmentId, payload)
        : await api.platform.createAppointment(payload);

      setAppointments((previous) => {
        const next = editingAppointmentId
          ? previous.map((item) => (item.id === savedAppointment.id ? savedAppointment : item))
          : [savedAppointment, ...previous];
        return next
          .slice()
          .sort((left, right) => `${left.appointmentDate} ${left.appointmentTime}`.localeCompare(`${right.appointmentDate} ${right.appointmentTime}`));
      });

      if ((savedAppointment.conflictCount ?? 0) > 0) {
        showInfo('Conflito detectado', 'O compromisso foi salvo, mas há sobreposição na agenda do consultor.');
      } else {
        showSuccess(
          editingAppointmentId ? 'Compromisso atualizado' : 'Compromisso agendado',
          'A agenda central foi atualizada com sucesso.'
        );
      }
      resetForm();
      await loadData();
    } catch (error) {
      console.error('Error saving appointment:', error);
      showError('Falha ao salvar', 'Não foi possível persistir o compromisso.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (appointment: Appointment) => {
    setEditingAppointmentId(appointment.id);
    setForm({
      clientId: appointment.clientId ?? '',
      projectId: appointment.projectId ?? '',
      consultantId: appointment.consultantId ?? '',
      type: appointment.type,
      appointmentDate: appointment.appointmentDate,
      appointmentTime: appointment.appointmentTime,
      durationMinutes: appointment.durationMinutes,
      observations: appointment.observations ?? '',
      status: appointment.status,
    });
  };

  const handleQuickStatusChange = async (appointment: Appointment, nextStatus: Appointment['status']) => {
    try {
      const updated = await api.platform.updateAppointment(appointment.id, { status: nextStatus });
      setAppointments((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      await loadData();
    } catch (error) {
      console.error('Error updating appointment status:', error);
      showError('Falha ao atualizar', 'Não foi possível alterar o status do compromisso.');
    }
  };

  const handleDelete = async (appointmentId: string) => {
    try {
      setDeletingAppointmentId(appointmentId);
      await api.platform.deleteAppointment(appointmentId);
      setAppointments((previous) => previous.filter((item) => item.id !== appointmentId));
      if (editingAppointmentId === appointmentId) {
        resetForm();
      }
      showSuccess('Compromisso removido', 'O item foi removido da agenda.');
    } catch (error) {
      console.error('Error deleting appointment:', error);
      showError('Falha ao excluir', 'Não foi possível remover o compromisso.');
    } finally {
      setDeletingAppointmentId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Agenda</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-300">
          Coordene a operação dos consultores com uma agenda única por cliente, projeto e tipo de atendimento.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border border-gray-200/70 bg-white/90 p-4 dark:border-gray-700 dark:bg-gray-800/80">
          <p className="text-sm text-gray-500 dark:text-gray-400">Compromissos filtrados</p>
          <p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{scheduleSummary.total}</p>
        </Card>
        <Card className="border border-amber-200/70 bg-amber-50/80 p-4 dark:border-amber-700/50 dark:bg-amber-950/20">
          <p className="text-sm text-amber-700 dark:text-amber-300">Conflitos</p>
          <p className="mt-2 text-2xl font-semibold text-amber-900 dark:text-amber-100">{scheduleSummary.conflicts}</p>
        </Card>
        <Card className="border border-emerald-200/70 bg-emerald-50/80 p-4 dark:border-emerald-700/50 dark:bg-emerald-950/20">
          <p className="text-sm text-emerald-700 dark:text-emerald-300">Confirmados</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-900 dark:text-emerald-100">{scheduleSummary.confirmed}</p>
        </Card>
        <Card className="border border-rose-200/70 bg-rose-50/80 p-4 dark:border-rose-700/50 dark:bg-rose-950/20">
          <p className="text-sm text-rose-700 dark:text-rose-300">Cancelados</p>
          <p className="mt-2 text-2xl font-semibold text-rose-900 dark:text-rose-100">{scheduleSummary.cancelled}</p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Agenda consolidada</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                Visualize conflitos, confirmações e cancelamentos por consultor.
              </p>
            </div>
            <Button variant="ghost" onClick={() => void loadData()} loading={loading} icon={RefreshCcw}>
              Recarregar
            </Button>
          </div>

          <div className="mb-4 grid gap-3 md:grid-cols-3">
            <Select
              label="Consultor"
              value={consultantFilter}
              onChange={(event) => setConsultantFilter(event.target.value)}
              options={[{ value: 'all', label: 'Todos os consultores' }, ...consultantOptions]}
            />
            <Select
              label="Status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as 'all' | Appointment['status'])}
              options={[
                { value: 'all', label: 'Todos os status' },
                { value: 'scheduled', label: 'Agendado' },
                { value: 'confirmed', label: 'Confirmado' },
                { value: 'completed', label: 'Concluído' },
                { value: 'cancelled', label: 'Cancelado' },
              ]}
            />
            <Input label="Data" type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} />
          </div>

          <div className="space-y-3">
            {filteredAppointments.length === 0 && !loading ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum agendamento encontrado com os filtros atuais.</p>
            ) : (
              filteredAppointments.map((appointment) => {
                const hasConflict = (appointment.conflictCount ?? 0) > 0;
                return (
                  <div
                    key={appointment.id}
                    className={`rounded-2xl border p-4 ${
                      hasConflict
                        ? 'border-amber-300 bg-amber-50/80 dark:border-amber-700/50 dark:bg-amber-950/20'
                        : 'border-gray-200/70 bg-gray-50 dark:border-gray-700 dark:bg-gray-900/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {appointment.type} em {new Date(`${appointment.appointmentDate}T00:00:00`).toLocaleDateString('pt-BR')}
                          </p>
                          <span className="rounded-full bg-accent-100 px-3 py-1 text-xs font-semibold uppercase text-accent-700 dark:bg-accent-900/40 dark:text-accent-300">
                            {appointment.status}
                          </span>
                          {hasConflict && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/80 px-3 py-1 text-xs font-semibold uppercase text-amber-900 dark:bg-amber-700/30 dark:text-amber-200">
                              <AlertTriangle size={12} />
                              {appointment.conflictCount} conflito(s)
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                          {appointment.appointmentTime} • {appointment.durationMinutes} min • {consultantNameMap.get(appointment.consultantId ?? '') || 'Consultor não definido'}
                        </p>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                          {clientNameMap.get(appointment.clientId ?? '') || 'Cliente não definido'}
                          {appointment.projectId ? ` • ${projectNameMap.get(appointment.projectId) || 'Projeto'}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" size="sm" onClick={() => handleEdit(appointment)}>
                          Reagendar
                        </Button>
                        {appointment.status !== 'confirmed' && appointment.status !== 'cancelled' && (
                          <Button variant="success" size="sm" onClick={() => void handleQuickStatusChange(appointment, 'confirmed')}>
                            Confirmar
                          </Button>
                        )}
                        {appointment.status !== 'completed' && appointment.status !== 'cancelled' && (
                          <Button variant="ghost" size="sm" onClick={() => void handleQuickStatusChange(appointment, 'completed')}>
                            Concluir
                          </Button>
                        )}
                        {appointment.status !== 'cancelled' && (
                          <Button variant="warning" size="sm" onClick={() => void handleQuickStatusChange(appointment, 'cancelled')}>
                            Cancelar
                          </Button>
                        )}
                        <Button
                          variant="danger"
                          size="sm"
                          icon={Trash2}
                          loading={deletingAppointmentId === appointment.id}
                          onClick={() => void handleDelete(appointment.id)}
                        >
                          Excluir
                        </Button>
                      </div>
                    </div>

                    {appointment.observations && (
                      <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">{appointment.observations}</p>
                    )}

                    {hasConflict && (
                      <div className="mt-3 rounded-2xl border border-amber-200 bg-white/70 p-3 dark:border-amber-700/40 dark:bg-gray-950/30">
                        <p className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">
                          Sobreposição detectada
                        </p>
                        <div className="mt-2 space-y-2">
                          {appointment.conflicts?.map((conflict) => (
                            <p key={conflict.appointmentId} className="text-sm text-amber-900 dark:text-amber-100">
                              {conflict.type} às {conflict.appointmentTime} por {conflict.durationMinutes} min ({conflict.status})
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              {editingAppointmentId ? 'Reagendar compromisso' : 'Novo compromisso'}
            </h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Lance visitas, treinamentos, reuniões ou suporte com validação de conflito por consultor.
            </p>
          </div>

          <div className="space-y-4">
            <Select
              label="Cliente"
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              options={clientOptions}
              placeholder="Selecione um cliente"
            />
            <Select
              label="Projeto"
              value={form.projectId}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
              options={projectOptions}
              placeholder="Selecione um projeto"
            />
            <Select
              label="Consultor"
              value={form.consultantId}
              onChange={(e) => setForm({ ...form, consultantId: e.target.value })}
              options={consultantOptions}
              placeholder="Selecione um consultor"
            />
            <Select
              label="Tipo"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as Appointment['type'] })}
              options={[
                { value: 'visita', label: 'Visita' },
                { value: 'treinamento', label: 'Treinamento' },
                { value: 'reuniao', label: 'Reunião' },
                { value: 'suporte', label: 'Suporte' },
              ]}
            />
            <div className="grid gap-3 md:grid-cols-2">
              <Input label="Data" type="date" value={form.appointmentDate} onChange={(e) => setForm({ ...form, appointmentDate: e.target.value })} />
              <Input label="Hora" type="time" value={form.appointmentTime} onChange={(e) => setForm({ ...form, appointmentTime: e.target.value })} icon={CalendarClock} />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                label="Duração (min)"
                type="number"
                value={String(form.durationMinutes)}
                onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value || 0) })}
                icon={Clock3}
              />
              <Select
                label="Status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as Appointment['status'] })}
                options={[
                  { value: 'scheduled', label: 'Agendado' },
                  { value: 'confirmed', label: 'Confirmado' },
                  { value: 'completed', label: 'Concluído' },
                  { value: 'cancelled', label: 'Cancelado' },
                ]}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">Observações</label>
              <textarea
                rows={4}
                value={form.observations}
                onChange={(e) => setForm({ ...form, observations: e.target.value })}
                className="w-full rounded-2xl border-2 border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm transition-all duration-200 hover:border-gray-400 focus:border-accent-600 focus:ring-4 focus:ring-accent-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:border-gray-500 dark:focus:border-accent-500 dark:focus:ring-accent-900/40"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => void handleSubmit()} loading={saving} icon={UserCheck}>
                {editingAppointmentId ? 'Salvar reagendamento' : 'Agendar'}
              </Button>
              {editingAppointmentId && (
                <Button variant="ghost" onClick={resetForm}>
                  Cancelar edição
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
