import React, { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Database, Gauge, PlugZap, RefreshCcw, ServerCrash, Wifi } from 'lucide-react';
import type { IntegrationMonitor, NocSnapshot } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';

interface NocOperationsPanelProps {
  organizationId: string;
}

const statusStyle: Record<IntegrationMonitor['status'], string> = {
  operational: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  degraded: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  down: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  maintenance: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
  unknown: 'bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300',
};

const severityStyle = {
  info: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
  warning: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  critical: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  resolved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
};

const serviceOptions = [
  { value: 'api', label: 'API' },
  { value: 'erp', label: 'ERP' },
  { value: 'crm', label: 'CRM' },
  { value: 'pdv', label: 'PDV' },
  { value: 'wms', label: 'WMS' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'database', label: 'Banco de dados' },
  { value: 'external_service', label: 'Serviço externo' },
  { value: 'cloud', label: 'Cloud' },
];

const statusOptions = [
  { value: 'unknown', label: 'Desconhecido' },
  { value: 'operational', label: 'Operacional' },
  { value: 'degraded', label: 'Degradado' },
  { value: 'down', label: 'Indisponível' },
  { value: 'maintenance', label: 'Manutenção' },
];

const scoreTone = (score: number) => {
  if (score >= 80) return 'text-emerald-600 dark:text-emerald-300';
  if (score >= 60) return 'text-amber-600 dark:text-amber-300';
  return 'text-rose-600 dark:text-rose-300';
};

export const NocOperationsPanel: React.FC<NocOperationsPanelProps> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<NocSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: '',
    serviceType: 'api' as IntegrationMonitor['serviceType'],
    provider: '',
    endpointUrl: '',
    status: 'unknown' as IntegrationMonitor['status'],
  });

  const loadSnapshot = async () => {
    try {
      setLoading(true);
      setSnapshot(await api.platform.getNocSnapshot(organizationId));
    } catch (error) {
      console.error('Error loading NOC snapshot:', error);
      showError('Falha no NOC', 'Não foi possível carregar o monitoramento de integrações.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSnapshot();
  }, [organizationId]);

  const topRisks = useMemo(() => snapshot?.riskRadar.slice(0, 4) || [], [snapshot]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      showError('Monitor incompleto', 'Informe o nome do monitor.');
      return;
    }

    try {
      setCreating(true);
      await api.platform.createIntegrationMonitor(organizationId, form);
      setForm({ name: '', serviceType: 'api', provider: '', endpointUrl: '', status: 'unknown' });
      await loadSnapshot();
      showSuccess('Monitor criado', 'A integração foi adicionada ao NOC.');
    } catch (error) {
      console.error('Error creating monitor:', error);
      showError('Falha ao criar monitor', 'Não foi possível adicionar esta integração.');
    } finally {
      setCreating(false);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-72 animate-pulse rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900" />;
  }

  if (!snapshot) {
    return null;
  }

  return (
    <Card className="border border-gray-200/70 bg-white/95 dark:border-gray-700 dark:bg-gray-800/90">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-cyan-100 p-3 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300">
              <Wifi size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
                NOC de integrações
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Disponibilidade, filas e conectores críticos</h2>
            </div>
          </div>
          <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-300">
            Última consolidação em {new Date(snapshot.generatedAt).toLocaleString('pt-BR')}. Os estados são dados informados, não verificações automáticas confirmadas.
          </p>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="rounded-2xl border border-gray-200 bg-gray-50 px-5 py-4 dark:border-gray-700 dark:bg-gray-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">Score NOC</p>
            <p className={`text-4xl font-bold ${snapshot.nocScore === null ? 'text-gray-600 dark:text-gray-300' : scoreTone(snapshot.nocScore)}`}>
              {snapshot.nocScore === null ? 'Sem dados' : <>{snapshot.nocScore}<span className="text-lg text-gray-400">/100</span></>}
            </p>
          </div>
          <Button variant="secondary" onClick={() => void loadSnapshot()} loading={loading}>
            <RefreshCcw size={16} />
            Atualizar
          </Button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: 'Monitores ativos', value: snapshot.summary.totalMonitors, icon: PlugZap, tone: 'text-gray-700 dark:text-gray-200' },
          { label: 'Operacionais', value: snapshot.summary.operational, icon: CheckCircle2, tone: 'text-emerald-600 dark:text-emerald-300' },
          { label: 'Incidentes', value: snapshot.summary.activeIncidents, icon: ServerCrash, tone: snapshot.summary.activeIncidents > 0 ? 'text-rose-600 dark:text-rose-300' : 'text-gray-700 dark:text-gray-200' },
          { label: 'Resposta média', value: snapshot.summary.averageResponseTimeMs === null ? 'Sem dados' : `${snapshot.summary.averageResponseTimeMs}ms`, icon: Gauge, tone: 'text-blue-600 dark:text-blue-300' },
          { label: 'Maior atraso', value: `${snapshot.summary.syncLagMinutes}min`, icon: Database, tone: snapshot.summary.syncLagMinutes > 30 ? 'text-amber-600 dark:text-amber-300' : 'text-gray-700 dark:text-gray-200' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/70">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
              <Icon size={18} className={tone} />
            </div>
            <p className={`mt-3 text-2xl font-bold ${tone}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <section>
          <div className="mb-3 flex items-center gap-2">
            <Activity size={18} className="text-cyan-600 dark:text-cyan-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Monitores</h3>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {snapshot.monitors.map((monitor) => (
              <div key={monitor.id} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/70">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white">{monitor.name}</h4>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {monitor.provider || monitor.serviceType} {monitor.endpointUrl ? `· ${monitor.endpointUrl}` : ''}
                    </p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-[11px] font-semibold uppercase ${statusStyle[monitor.status]}`}>
                    {monitor.status}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                  <div className="rounded-xl bg-white px-3 py-2 dark:bg-gray-950">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Resposta</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{monitor.responseTimeMs}ms</p>
                  </div>
                  <div className="rounded-xl bg-white px-3 py-2 dark:bg-gray-950">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Uptime</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{monitor.uptimePercent}%</p>
                  </div>
                  <div className="rounded-xl bg-white px-3 py-2 dark:bg-gray-950">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Atraso</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{monitor.syncLagMinutes}min</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {monitor.lastCheckAt ? `Último registro ${new Date(monitor.lastCheckAt).toLocaleString('pt-BR')} (não confirmado por sonda)` : 'Sem registro de verificação'}
                  </p>
                  <span className="text-xs text-gray-500">Verificação automática indisponível</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <form onSubmit={handleCreate} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/70">
            <h3 className="font-semibold text-gray-900 dark:text-white">Novo monitor</h3>
            <div className="mt-4 space-y-3">
              <Input
                label="Nome"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="API fiscal, Pix, e-commerce..."
              />
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                <Select
                  label="Tipo"
                  value={form.serviceType}
                  onChange={(event) => setForm((current) => ({ ...current, serviceType: event.target.value as IntegrationMonitor['serviceType'] }))}
                  options={serviceOptions}
                />
                <Select
                  label="Status inicial"
                  value={form.status}
                  onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as IntegrationMonitor['status'] }))}
                  options={statusOptions}
                />
              </div>
              <Input
                label="Fornecedor"
                value={form.provider}
                onChange={(event) => setForm((current) => ({ ...current, provider: event.target.value }))}
                placeholder="Fornecedor ou sistema"
              />
              <Input
                label="Endpoint"
                value={form.endpointUrl}
                onChange={(event) => setForm((current) => ({ ...current, endpointUrl: event.target.value }))}
                placeholder="https://api.exemplo.com/health"
              />
              <Button type="submit" className="w-full" loading={creating}>
                <PlugZap size={16} />
                Adicionar monitor
              </Button>
            </div>
          </form>

          <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="mb-3 flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-600 dark:text-amber-300" />
              <h3 className="font-semibold text-gray-900 dark:text-white">Radar NOC</h3>
            </div>
            <div className="space-y-2">
              {topRisks.map((risk) => (
                <p key={`${risk.title}-${risk.description}`} className="rounded-xl bg-white px-3 py-2 text-sm text-gray-700 dark:bg-gray-950 dark:text-gray-300">
                  <strong>{risk.title}:</strong> {risk.description}
                </p>
              ))}
              {topRisks.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Sem risco operacional nas integrações ativas.</p>}
            </div>
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/70">
        <div className="mb-3 flex items-center gap-2">
          <ServerCrash size={18} className="text-rose-600 dark:text-rose-300" />
          <h3 className="font-semibold text-gray-900 dark:text-white">Eventos recentes</h3>
        </div>
        <div className="grid gap-2 xl:grid-cols-2">
          {snapshot.events.slice(0, 8).map((event) => (
            <div key={event.id} className="rounded-xl bg-white px-3 py-2 dark:bg-gray-950">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm text-gray-700 dark:text-gray-300">{event.message}</p>
                <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold uppercase ${severityStyle[event.severity]}`}>
                  {event.severity}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {new Date(event.occurredAt).toLocaleString('pt-BR')}
              </p>
            </div>
          ))}
          {snapshot.events.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Nenhum evento registrado ainda.</p>}
        </div>
      </section>
    </Card>
  );
};
