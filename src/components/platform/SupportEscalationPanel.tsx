import React, { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCcw, ShieldAlert, Timer, UserRoundCog } from 'lucide-react';
import type { SupportEscalationSnapshot } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../common/Card';
import { Button } from '../common/Button';

interface SupportEscalationPanelProps {
  organizationId: string;
}

const levelLabel = {
  supervisor: 'Supervisor',
  coordinator: 'Coordenador',
  management: 'Gerência',
};

const levelStyle = {
  supervisor: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  coordinator: 'bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300',
  management: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
};

export const SupportEscalationPanel: React.FC<SupportEscalationPanelProps> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<SupportEscalationSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);

  const loadSnapshot = async () => {
    try {
      setLoading(true);
      setSnapshot(await api.platform.getSupportEscalations(organizationId));
    } catch (error) {
      console.error('Error loading support escalations:', error);
      showError('Falha nos escalonamentos', 'Não foi possível carregar a fila de SLA.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSnapshot();
  }, [organizationId]);

  const handleRun = async () => {
    try {
      setRunning(true);
      const data = await api.platform.runSupportEscalationSweep(organizationId);
      setSnapshot(data);
      showSuccess('Varredura concluída', `${data.summary.newEscalations} novos escalonamentos gerados.`);
    } catch (error) {
      console.error('Error running support escalations:', error);
      showError('Falha na varredura', 'Não foi possível executar o escalonamento automático.');
    } finally {
      setRunning(false);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-48 animate-pulse rounded-lg border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900" />;
  }

  if (!snapshot) {
    return null;
  }

  return (
    <Card className="border border-amber-200 bg-amber-50/80 dark:border-amber-900/50 dark:bg-amber-950/10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-100 p-3 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
              <ShieldAlert size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                Escalonamento automático
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">SLA 24h, 48h e 72h</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Chamados abertos são direcionados para supervisão, coordenação e gerência conforme tempo em fila.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void loadSnapshot()} loading={loading}>
            <RefreshCcw size={16} />
            Atualizar
          </Button>
          <Button onClick={() => void handleRun()} loading={running}>
            <AlertTriangle size={16} />
            Executar varredura
          </Button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-5">
        {[
          { label: 'Chamados abertos', value: snapshot.summary.openTickets, icon: Timer },
          { label: 'SLA vencido', value: snapshot.summary.overdueSla, icon: AlertTriangle },
          { label: 'Supervisor', value: snapshot.summary.supervisorQueue, icon: UserRoundCog },
          { label: 'Coordenação', value: snapshot.summary.coordinatorQueue, icon: UserRoundCog },
          { label: 'Gerência', value: snapshot.summary.managementQueue, icon: ShieldAlert },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900/70">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
              <Icon size={16} className="text-amber-600 dark:text-amber-300" />
            </div>
            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <section>
          <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Escalonamentos recentes</h3>
          <div className="space-y-2">
            {snapshot.escalations.slice(0, 6).map((escalation) => (
              <div key={escalation.id} className="rounded-lg bg-white p-3 dark:bg-gray-950">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{escalation.ticketTitle}</p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{escalation.reason}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold uppercase ${levelStyle[escalation.escalationLevel]}`}>
                    {levelLabel[escalation.escalationLevel]}
                  </span>
                </div>
              </div>
            ))}
            {snapshot.escalations.length === 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">Nenhum escalonamento registrado ainda.</p>
            )}
          </div>
        </section>

        <section>
          <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Candidatos em atenção</h3>
          <div className="space-y-2">
            {snapshot.pendingTickets.slice(0, 6).map((ticket) => (
              <div key={ticket.id} className="rounded-lg bg-white p-3 dark:bg-gray-950">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{ticket.title}</p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                      {ticket.clientName || 'Cliente não informado'} · {ticket.elapsedHours}h em aberto
                    </p>
                  </div>
                  {ticket.nextEscalationLevel && (
                    <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold uppercase ${levelStyle[ticket.nextEscalationLevel]}`}>
                      {levelLabel[ticket.nextEscalationLevel]}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {snapshot.pendingTickets.length === 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">Sem candidatos para escalonamento no momento.</p>
            )}
          </div>
        </section>
      </div>
    </Card>
  );
};
