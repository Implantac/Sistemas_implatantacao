import React, { useEffect, useRef, useState } from 'react';
import { CalendarDays, MapPin, Trash2 } from 'lucide-react';
import type { Visit } from '../../types';
import { api } from '../../services/api';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';

export const PlatformVisitCenter: React.FC = () => {
  const { user } = useAuth();
  const canManage = user?.role === 'admin_saas' || user?.role === 'project_manager';
  return (
    <PlatformGuard title="Visitas de Implantação" description="Agenda de visitas por organização.">
      {({ organizationId }) => canManage
        ? <PlatformVisitCenterContent key={organizationId} organizationId={organizationId} />
        : <p>Visitas estão temporariamente restritas à gestão até haver escopo seguro por projeto.</p>}
    </PlatformGuard>
  );
};

const PlatformVisitCenterContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const requestVersion = useRef(0);

  const loadData = async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setLoadError(false);
    try {
      const rows = await api.platform.getVisits(organizationId);
      if (version === requestVersion.current) setVisits(rows);
    } catch (error) {
      console.error('Error loading platform visits:', error);
      if (version === requestVersion.current) { setVisits([]); setLoadError(true); }
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    return () => { requestVersion.current += 1; };
  }, [organizationId]);

  const handleStatusChange = async (visitId: string, status: Visit['status']) => {
    try {
      const updated = await api.platform.updateVisit(visitId, { status });
      setVisits(current => current.map(visit => visit.id === visitId ? updated : visit));
    } catch (error) {
      console.error('Error updating visit status:', error);
      showError('Falha ao atualizar visita', 'Não foi possível atualizar o status. Recarregue a agenda antes de tentar novamente.');
    }
  };

  const handleDelete = async (visitId: string) => {
    if (!window.confirm('Excluir esta visita? Esta operação não pode ser desfeita.')) return;
    try {
      await api.platform.deleteVisit(visitId);
      setVisits(current => current.filter(visit => visit.id !== visitId));
      showSuccess('Visita removida', 'A visita foi excluída do tenant.');
    } catch (error) {
      console.error('Error deleting visit:', error);
      showError('Falha ao excluir visita', error instanceof Error ? error.message : 'O resultado pode ser incerto. Recarregue a agenda antes de tentar novamente.');
    }
  };

  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-bold text-gray-900 dark:text-white">Visitas</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-300">Agenda de visitas da organização.</p></div>
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
        Criação nesta central temporariamente indisponível enquanto os vínculos de empresa, projeto e responsável são revisados.
      </p>
      <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Agenda de visitas</h2>
          <Button variant="ghost" onClick={() => void loadData()} loading={loading}>Recarregar</Button>
        </div>
        {loading ? <p>Carregando visitas...</p> : loadError ? (
          <p role="alert" className="text-red-700 dark:text-red-300">Não foi possível carregar as visitas. Confira sua permissão ou recarregue a agenda.</p>
        ) : visits.length === 0 ? <p className="text-sm text-gray-500">Nenhuma visita registrada.</p> : (
          <div className="space-y-3">{visits.map(visit => (
            <div key={visit.id} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-semibold text-gray-900 dark:text-white">{visit.title}</p><p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{visit.clientName}</p></div>
                <div className="flex items-center gap-2"><span className="rounded-full bg-accent-100 px-3 py-1 text-xs font-semibold uppercase text-accent-700 dark:bg-accent-900/40 dark:text-accent-300">{visit.status}</span>
                  <button type="button" aria-label={`Excluir visita ${visit.title}`} onClick={() => void handleDelete(visit.id)} className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"><Trash2 size={16}/></button>
                </div>
              </div>
              <div className="mt-3 grid gap-2 text-sm text-gray-600 dark:text-gray-300 md:grid-cols-2">
                <p className="flex items-center gap-2"><CalendarDays size={14}/>{new Date(visit.scheduledDate).toLocaleString('pt-BR')}</p>
                <p className="flex items-center gap-2"><MapPin size={14}/>{visit.address}</p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {visit.status === 'scheduled' && <Button size="sm" variant="secondary" onClick={() => void handleStatusChange(visit.id, 'confirmed')}>Confirmar</Button>}
                {(visit.status === 'scheduled' || visit.status === 'confirmed') && <Button size="sm" variant="secondary" onClick={() => void handleStatusChange(visit.id, 'in_progress')}>Iniciar</Button>}
                {visit.status === 'in_progress' && <Button size="sm" onClick={() => void handleStatusChange(visit.id, 'completed')}>Concluir</Button>}
                {visit.status !== 'completed' && visit.status !== 'cancelled' && <Button size="sm" variant="ghost" onClick={() => void handleStatusChange(visit.id, 'cancelled')}>Cancelar</Button>}
              </div>
            </div>
          ))}</div>
        )}
      </Card>
    </div>
  );
};
