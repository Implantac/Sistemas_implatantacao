import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, MapPin, Plus, Trash2 } from 'lucide-react';
import type { ClientAccount, Visit } from '../../types';
import { api } from '../../services/api';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';

export const PlatformVisitCenter: React.FC = () => (
  <PlatformGuard
    title="Visitas de Implantação"
    description="Registre visitas presenciais por cliente, projeto e consultor dentro do tenant SaaS."
  >
    {({ organizationId }) => <PlatformVisitCenterContent organizationId={organizationId} />}
  </PlatformGuard>
);

const PlatformVisitCenterContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const { projects, users } = useData();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    clientId: '',
    projectId: '',
    assignedToId: '',
    clientName: '',
    clientContact: '',
    address: '',
    scheduledDate: `${new Date().toISOString().slice(0, 10)}T09:00`,
    duration: 120,
    priority: 'medium' as Visit['priority'],
    notes: '',
  });

  const consultantOptions = useMemo(
    () => users
      .filter((user) => ['consultant', 'project_manager', 'admin_saas'].includes(user.role))
      .map((user) => ({ value: user.id, label: user.name })),
    [users]
  );

  const clientOptions = useMemo(
    () => clients.map((client) => ({ value: client.id, label: client.company })),
    [clients]
  );

  const projectOptions = useMemo(
    () => projects
      .filter((project) => !form.clientId || project.clientId === form.clientId)
      .map((project) => ({ value: project.id, label: project.name })),
    [form.clientId, projects]
  );

  const loadData = async () => {
    try {
      setLoading(true);
      const [visitRows, clientRows] = await Promise.all([
        api.platform.getVisits(organizationId),
        api.platform.getClients(organizationId),
      ]);
      setVisits(visitRows);
      setClients(clientRows);
    } catch (error) {
      console.error('Error loading platform visits:', error);
      showError('Falha ao carregar visitas', 'Não foi possível carregar as visitas do tenant.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [organizationId]);

  const handleCreate = async () => {
    if (!form.title.trim() || !form.clientName.trim() || !form.address.trim() || !form.scheduledDate) {
      showError('Dados incompletos', 'Informe título, cliente, endereço e data da visita.');
      return;
    }

    try {
      setSaving(true);
      const visit = await api.platform.createVisit({
        organizationId,
        clientId: form.clientId || undefined,
        projectId: form.projectId || undefined,
        assignedToId: form.assignedToId || undefined,
        title: form.title.trim(),
        clientName: form.clientName.trim(),
        clientContact: form.clientContact || undefined,
        address: form.address.trim(),
        scheduledDate: form.scheduledDate,
        duration: Number(form.duration),
        priority: form.priority,
        notes: form.notes || undefined,
      });

      setVisits((current) => [visit, ...current]);
      setForm({
        title: '',
        clientId: '',
        projectId: '',
        assignedToId: '',
        clientName: '',
        clientContact: '',
        address: '',
        scheduledDate: `${new Date().toISOString().slice(0, 10)}T09:00`,
        duration: 120,
        priority: 'medium',
        notes: '',
      });
      showSuccess('Visita registrada', 'A visita foi criada no fluxo SaaS.');
    } catch (error) {
      console.error('Error creating platform visit:', error);
      showError('Falha ao salvar visita', 'Não foi possível registrar a visita.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (visitId: string, status: Visit['status']) => {
    try {
      const updated = await api.platform.updateVisit(visitId, { status });
      setVisits((current) => current.map((visit) => (visit.id === visitId ? updated : visit)));
    } catch (error) {
      console.error('Error updating visit status:', error);
      showError('Falha ao atualizar visita', 'Não foi possível atualizar o status.');
    }
  };

  const handleDelete = async (visitId: string) => {
    try {
      await api.platform.deleteVisit(visitId);
      setVisits((current) => current.filter((visit) => visit.id !== visitId));
      showSuccess('Visita removida', 'A visita foi excluída do tenant.');
    } catch (error) {
      console.error('Error deleting visit:', error);
      showError('Falha ao excluir visita', 'Não foi possível excluir a visita.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Visitas</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-300">
          Operação enxuta para visitas presenciais sem depender do board legado.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Agenda de visitas</h2>
            <Button variant="ghost" onClick={() => void loadData()} loading={loading}>
              Recarregar
            </Button>
          </div>

          <div className="space-y-3">
            {visits.length === 0 && !loading ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma visita registrada.</p>
            ) : (
              visits.map((visit) => (
                <div
                  key={visit.id}
                  className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">{visit.title}</p>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{visit.clientName}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-accent-100 px-3 py-1 text-xs font-semibold uppercase text-accent-700 dark:bg-accent-900/40 dark:text-accent-300">
                        {visit.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDelete(visit.id)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2 text-sm text-gray-600 dark:text-gray-300 md:grid-cols-2">
                    <p className="flex items-center gap-2">
                      <CalendarDays size={14} />
                      {new Date(visit.scheduledDate).toLocaleString('pt-BR')}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin size={14} />
                      {visit.address}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {visit.status === 'scheduled' && (
                      <Button size="sm" variant="secondary" onClick={() => void handleStatusChange(visit.id, 'confirmed')}>
                        Confirmar
                      </Button>
                    )}
                    {(visit.status === 'scheduled' || visit.status === 'confirmed') && (
                      <Button size="sm" variant="secondary" onClick={() => void handleStatusChange(visit.id, 'in_progress')}>
                        Iniciar
                      </Button>
                    )}
                    {visit.status === 'in_progress' && (
                      <Button size="sm" onClick={() => void handleStatusChange(visit.id, 'completed')}>
                        Concluir
                      </Button>
                    )}
                    {visit.status !== 'completed' && visit.status !== 'cancelled' && (
                      <Button size="sm" variant="ghost" onClick={() => void handleStatusChange(visit.id, 'cancelled')}>
                        Cancelar
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Nova visita</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Lance rapidamente uma visita operacional por cliente, projeto e consultor.
            </p>
          </div>

          <div className="space-y-4">
            <Input
              label="Título"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="Ex.: Diagnóstico presencial"
            />
            <Select
              label="Cliente"
              value={form.clientId}
              onChange={(event) => {
                const selectedClient = clients.find((client) => client.id === event.target.value);
                setForm({
                  ...form,
                  clientId: event.target.value,
                  clientName: selectedClient?.company || form.clientName,
                  clientContact: selectedClient?.responsibleName || form.clientContact,
                });
              }}
              options={clientOptions}
              placeholder="Selecione um cliente"
            />
            <Select
              label="Projeto"
              value={form.projectId}
              onChange={(event) => setForm({ ...form, projectId: event.target.value })}
              options={projectOptions}
              placeholder="Selecione um projeto"
            />
            <Select
              label="Consultor"
              value={form.assignedToId}
              onChange={(event) => setForm({ ...form, assignedToId: event.target.value })}
              options={consultantOptions}
              placeholder="Selecione um consultor"
            />
            <Input
              label="Cliente exibido"
              value={form.clientName}
              onChange={(event) => setForm({ ...form, clientName: event.target.value })}
            />
            <Input
              label="Contato"
              value={form.clientContact}
              onChange={(event) => setForm({ ...form, clientContact: event.target.value })}
            />
            <Input
              label="Endereço"
              value={form.address}
              onChange={(event) => setForm({ ...form, address: event.target.value })}
            />
            <Input
              label="Data e hora"
              type="datetime-local"
              value={form.scheduledDate}
              onChange={(event) => setForm({ ...form, scheduledDate: event.target.value })}
            />
            <Input
              label="Duração (min)"
              type="number"
              value={String(form.duration)}
              onChange={(event) => setForm({ ...form, duration: Number(event.target.value || 0) })}
            />
            <Select
              label="Prioridade"
              value={form.priority}
              onChange={(event) => setForm({ ...form, priority: event.target.value as Visit['priority'] })}
              options={[
                { value: 'low', label: 'Baixa' },
                { value: 'medium', label: 'Média' },
                { value: 'high', label: 'Alta' },
                { value: 'urgent', label: 'Urgente' },
              ]}
            />
            <div className="space-y-1">
              <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">Observações</label>
              <textarea
                rows={4}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                className="w-full rounded-2xl border-2 border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm transition-all duration-200 hover:border-gray-400 focus:border-accent-600 focus:ring-4 focus:ring-accent-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:border-gray-500 dark:focus:border-accent-500 dark:focus:ring-accent-900/40"
              />
            </div>
            <Button onClick={() => void handleCreate()} loading={saving}>
              <Plus size={16} className="mr-2" />
              Registrar visita
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
