import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Flame, PlayCircle, RefreshCcw, ShieldAlert, Siren, Wrench } from 'lucide-react';
import type { DevFireIncident, DevFireSnapshot, SupportTicket, User } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';

interface DevFirePanelProps {
  organizationId: string;
  tickets: SupportTicket[];
  users: User[];
  onChanged: () => Promise<void> | void;
}

const severityOptions = [
  { value: 'production_down', label: 'Produção parada' },
  { value: 'data_loss', label: 'Perda de dados' },
  { value: 'security', label: 'Segurança' },
  { value: 'financial_blocker', label: 'Bloqueio financeiro' },
  { value: 'critical_degradation', label: 'Degradação crítica' },
];

const severityLabel = Object.fromEntries(severityOptions.map((option) => [option.value, option.label])) as Record<DevFireIncident['severity'], string>;

const statusLabel: Record<DevFireIncident['status'], string> = {
  declared: 'Declarado',
  war_room: 'Sala de guerra',
  fixing: 'Correção',
  monitoring: 'Monitoramento',
  resolved: 'Resolvido',
  cancelled: 'Cancelado',
};

const isProductionCritical = (ticket: SupportTicket) => {
  const category = String(ticket.category || '').toLowerCase();
  const environment = String(ticket.metadata?.environment || ticket.metadata?.ambiente || '').toLowerCase();
  return ticket.priority === 'critical' && (
    category.includes('prod') ||
    category.includes('produção') ||
    category.includes('producao') ||
    ['production', 'prod', 'producao', 'produção'].includes(environment)
  );
};

export const DevFirePanel: React.FC<DevFirePanelProps> = ({ organizationId, tickets, users, onChanged }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<DevFireSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    ticketId: '',
    severity: 'production_down' as DevFireIncident['severity'],
    impactSummary: '',
    mitigationPlan: '',
    commanderId: '',
    developerOwnerId: '',
  });

  const userOptions = useMemo(
    () => users
      .filter((user) => ['admin_saas', 'project_manager', 'consultant'].includes(user.role))
      .map((user) => ({ value: user.id, label: user.name })),
    [users]
  );

  const localCandidates = useMemo(
    () => tickets.filter((ticket) => isProductionCritical(ticket) && !['resolved', 'closed'].includes(ticket.status)),
    [tickets]
  );

  const candidateOptions = useMemo(() => {
    const candidates = snapshot?.candidateTickets.length ? snapshot.candidateTickets : localCandidates;
    return candidates.map((ticket) => ({
      value: ticket.id,
      label: `${ticket.clientName || 'Cliente'} · ${ticket.title}`,
    }));
  }, [localCandidates, snapshot]);

  const loadSnapshot = async () => {
    try {
      setLoading(true);
      setSnapshot(await api.platform.getDevFireSnapshot(organizationId));
    } catch (error) {
      console.error('Error loading Dev Fire:', error);
      showError('Falha no Dev Fire', 'Não foi possível carregar incidentes críticos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSnapshot();
  }, [organizationId]);

  useEffect(() => {
    if (!form.ticketId && candidateOptions[0]) {
      setForm((current) => ({ ...current, ticketId: candidateOptions[0].value }));
    }
  }, [candidateOptions, form.ticketId]);

  const handleDeclare = async () => {
    if (!form.ticketId) {
      showError('Chamado obrigatório', 'Selecione um chamado crítico de produção.');
      return;
    }

    const selected = [...(snapshot?.candidateTickets || []), ...localCandidates].find((ticket) => ticket.id === form.ticketId);
    if (selected && !isProductionCritical(selected)) {
      showError('Regra Dev Fire', 'Dev Fire só pode ser acionado para crítico de produção.');
      return;
    }

    try {
      setSavingId(form.ticketId);
      await api.platform.declareDevFire(form.ticketId, {
        severity: form.severity,
        impactSummary: form.impactSummary.trim() || selected?.description || selected?.title || 'Incidente crítico de produção.',
        mitigationPlan: form.mitigationPlan.trim() || undefined,
        commanderId: form.commanderId || undefined,
        developerOwnerId: form.developerOwnerId || undefined,
      });
      setForm((current) => ({ ...current, ticketId: '', impactSummary: '', mitigationPlan: '' }));
      await loadSnapshot();
      await onChanged();
      showSuccess('Dev Fire acionado', 'Incidente crítico entrou no fluxo exclusivo de desenvolvimento.');
    } catch (error) {
      console.error('Error declaring Dev Fire:', error);
      showError('Falha ao acionar Dev Fire', 'Verifique se o chamado é crítico e de produção.');
    } finally {
      setSavingId(null);
    }
  };

  const handleStatus = async (incident: DevFireIncident, status: DevFireIncident['status']) => {
    try {
      setSavingId(incident.id);
      await api.platform.updateDevFireIncident(incident.id, {
        status,
        mitigationPlan: status === 'monitoring' ? incident.mitigationPlan || 'Correção aplicada, aguardando estabilidade.' : undefined,
        resolutionSummary: status === 'resolved' ? incident.resolutionSummary || 'Incidente estabilizado e resolvido.' : undefined,
      });
      await loadSnapshot();
      await onChanged();
      showSuccess('Dev Fire atualizado', `${incident.ticketTitle || 'Incidente'}: ${statusLabel[status]}.`);
    } catch (error) {
      console.error('Error updating Dev Fire:', error);
      showError('Falha ao atualizar Dev Fire', 'Não foi possível mudar o status do incidente.');
    } finally {
      setSavingId(null);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-64 animate-pulse rounded-lg border border-red-200 bg-red-50 dark:border-red-950 dark:bg-red-950/20" />;
  }

  if (!snapshot) return null;

  return (
    <Card className="border border-red-200 bg-red-50/80 dark:border-red-950/60 dark:bg-red-950/10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-red-100 p-3 text-red-700 dark:bg-red-950/50 dark:text-red-300">
              <Flame size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-red-700 dark:text-red-300">
                Dev Fire
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Incidentes críticos de produção</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Fluxo exclusivo para produção crítica, com sala de guerra, dono técnico, mitigação e resolução auditável.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadSnapshot()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: 'Ativos', value: snapshot.summary.activeIncidents, icon: Siren },
          { label: 'Sala de guerra', value: snapshot.summary.warRooms, icon: ShieldAlert },
          { label: 'Monitorando', value: snapshot.summary.monitoring, icon: PlayCircle },
          { label: 'Resolvidos hoje', value: snapshot.summary.resolvedToday, icon: Wrench },
          { label: 'Candidatos', value: snapshot.summary.candidateTickets, icon: AlertTriangle },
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

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.75fr)]">
        <section>
          <div className="mb-3 flex items-center gap-2">
            <Siren size={18} className="text-red-700 dark:text-red-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Incidentes</h3>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {snapshot.incidents.slice(0, 8).map((incident) => (
              <div key={incident.id} className="rounded-lg bg-white p-4 dark:bg-gray-950">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{incident.ticketTitle}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {incident.clientName || 'Sem cliente'} · {incident.productName || 'Sem produto'}
                    </p>
                  </div>
                  <span className="rounded-full bg-red-100 px-2 py-1 text-[11px] font-semibold uppercase text-red-700 dark:bg-red-950/50 dark:text-red-300">
                    {statusLabel[incident.status]}
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-gray-700 dark:text-gray-200">{incident.impactSummary}</p>
                <div className="mt-3 grid gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <span>{severityLabel[incident.severity]}</span>
                  <span>Comando: {incident.commanderName || 'Não definido'}</span>
                  <span>Dev: {incident.developerOwnerName || 'Não definido'}</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {incident.status === 'declared' && (
                    <Button size="sm" variant="danger" onClick={() => void handleStatus(incident, 'war_room')} loading={savingId === incident.id}>
                      Sala de guerra
                    </Button>
                  )}
                  {['declared', 'war_room'].includes(incident.status) && (
                    <Button size="sm" variant="warning" onClick={() => void handleStatus(incident, 'fixing')} loading={savingId === incident.id}>
                      Correção
                    </Button>
                  )}
                  {incident.status === 'fixing' && (
                    <Button size="sm" variant="secondary" onClick={() => void handleStatus(incident, 'monitoring')} loading={savingId === incident.id}>
                      Monitorar
                    </Button>
                  )}
                  {incident.status === 'monitoring' && (
                    <Button size="sm" variant="success" onClick={() => void handleStatus(incident, 'resolved')} loading={savingId === incident.id}>
                      Resolver
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {snapshot.incidents.length === 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">Nenhum Dev Fire declarado.</p>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
            <h3 className="font-semibold text-gray-900 dark:text-white">Acionar Dev Fire</h3>
            <div className="mt-4 space-y-3">
              <Select label="Chamado crítico de produção" value={form.ticketId} onChange={(event) => setForm((current) => ({ ...current, ticketId: event.target.value }))} options={candidateOptions} placeholder="Selecione" />
              <Select label="Severidade" value={form.severity} onChange={(event) => setForm((current) => ({ ...current, severity: event.target.value as DevFireIncident['severity'] }))} options={severityOptions} />
              <Input label="Impacto" value={form.impactSummary} onChange={(event) => setForm((current) => ({ ...current, impactSummary: event.target.value }))} />
              <Input label="Mitigação inicial" value={form.mitigationPlan} onChange={(event) => setForm((current) => ({ ...current, mitigationPlan: event.target.value }))} />
              <Select label="Comandante" value={form.commanderId} onChange={(event) => setForm((current) => ({ ...current, commanderId: event.target.value }))} options={userOptions} placeholder="Selecione" />
              <Select label="Dono técnico" value={form.developerOwnerId} onChange={(event) => setForm((current) => ({ ...current, developerOwnerId: event.target.value }))} options={userOptions} placeholder="Selecione" />
              <Button onClick={() => void handleDeclare()} loading={savingId === form.ticketId} className="w-full" variant="danger">
                <Flame size={16} />
                Acionar Dev Fire
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-amber-100 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
            <h3 className="font-semibold text-gray-900 dark:text-white">Riscos e ações</h3>
            <div className="mt-3 space-y-2">
              {[...snapshot.riskRadar, ...snapshot.actionPlan].slice(0, 6).map((item) => (
                <div key={item.title} className="rounded-lg bg-white p-3 dark:bg-gray-950">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{item.title}</p>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                    {'description' in item ? item.description : `${item.ownerRole} · ${item.deadline}`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </Card>
  );
};
