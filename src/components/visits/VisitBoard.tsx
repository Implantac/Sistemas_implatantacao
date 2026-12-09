import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Plus, Filter, Calendar, Search, Download, AlertTriangle, Clock3, UserX, CheckCircle2, PlayCircle, XCircle } from 'lucide-react';
import { Visit, VisitColumn } from '../../types';
import VisitCard from './VisitCard';
import VisitFilters from './VisitFilters';
import type { VisitBoardFilters } from './VisitFilters';
import { addDays, endOfDay, format, isWithinInterval, parseISO, startOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';

const VisitModal = lazy(() => import('./VisitModal'));
const VisitCalendar = lazy(() => import('./VisitCalendar'));

const COLUMNS: VisitColumn[] = [
  {
    id: 'scheduled',
    title: 'Agendadas',
    status: 'scheduled',
    visits: [],
    color: 'from-blue-500 to-blue-600',
    icon: '📅',
    bgColor: 'bg-gradient-to-br from-blue-50 to-blue-100'
  },
  {
    id: 'confirmed',
    title: 'Confirmadas',
    status: 'confirmed',
    visits: [],
    color: 'from-green-500 to-green-600',
    icon: '✅',
    bgColor: 'bg-gradient-to-br from-green-50 to-green-100'
  },
  {
    id: 'in_progress',
    title: 'Em Andamento',
    status: 'in_progress',
    visits: [],
    color: 'from-yellow-500 to-yellow-600',
    icon: '🔄',
    bgColor: 'bg-gradient-to-br from-yellow-50 to-yellow-100'
  },
  {
    id: 'completed',
    title: 'Concluídas',
    status: 'completed',
    visits: [],
    color: 'from-purple-500 to-purple-600',
    icon: '✔️',
    bgColor: 'bg-gradient-to-br from-purple-50 to-purple-100'
  }
];

export default function VisitBoard() {
  const { visits, visitsLoadError, loading, refreshData, users, companies, addVisit, updateVisit, deleteVisit } = useData();
  const { showError, showInfo, showSuccess } = useToast();
  const [columns, setColumns] = useState<VisitColumn[]>(COLUMNS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);
  const [prefilledDate, setPrefilledDate] = useState<Date | null>(null);
  const [viewMode, setViewMode] = useState<'kanban' | 'calendar' | 'agenda'>('kanban');
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [quickFilter, setQuickFilter] = useState<'all' | 'today' | 'week' | 'overdue' | 'urgent' | 'unassigned'>('all');
  const [draggedVisitId, setDraggedVisitId] = useState<string | null>(null);
  const [dragSourceColumnId, setDragSourceColumnId] = useState<string | null>(null);
  const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);
  const [filters, setFilters] = useState<VisitBoardFilters>({
    dateRange: { start: '', end: '' },
    assignedTo: '',
    priority: '',
    project: ''
  });

  const availableAssignees = users;

  useEffect(() => {
    const updatedColumns = COLUMNS.map((column) => ({
      ...column,
      visits: visits.filter((visit) => visit.status === column.status)
    }));
    setColumns(updatedColumns);
  }, [visits]);

  const resetDragState = () => {
    setDraggedVisitId(null);
    setDragSourceColumnId(null);
    setDragOverColumnId(null);
  };

  const handleMoveVisit = async (visitId: string, sourceColumnId: string, destinationColumnId: string) => {
    resetDragState();

    if (sourceColumnId === destinationColumnId) {
      return;
    }

    const sourceColumn = columns.find((col) => col.id === sourceColumnId);
    const destColumn = columns.find((col) => col.id === destinationColumnId);

    if (!sourceColumn || !destColumn) return;

    const sourceVisits = Array.from(sourceColumn.visits);
    const visitIndex = sourceVisits.findIndex((visit) => visit.id === visitId);
    if (visitIndex === -1) return;

    const [movedVisit] = sourceVisits.splice(visitIndex, 1);
    const destVisits = [...destColumn.visits, { ...movedVisit, status: destColumn.status }];

    const previousColumns = columns;
    const nextColumns = columns.map((col) => {
      if (col.id === sourceColumnId) {
        return { ...col, visits: sourceVisits };
      }
      if (col.id === destinationColumnId) {
        return { ...col, visits: destVisits };
      }
      return col;
    });

    setColumns(nextColumns);

    try {
      await updateVisit(visitId, { status: destColumn.status });
    } catch (error) {
      console.error('Erro ao atualizar visita:', error);
      showError('Erro', 'Não foi possível atualizar o status da visita.');
      setColumns(previousColumns);
    }
  };

  const handleCreateVisit = () => {
    setSelectedVisit(null);
    setPrefilledDate(null);
    setIsModalOpen(true);
  };

  const handleEditVisit = (visit: Visit) => {
    setSelectedVisit(visit);
    setPrefilledDate(null);
    setIsModalOpen(true);
  };

  const handleCreateVisitFromDate = (date: Date) => {
    setSelectedVisit(null);
    setPrefilledDate(date);
    setIsModalOpen(true);
  };

  const handleSaveVisit = async (visit: Partial<Visit>) => {
    try {
      const existingVisits = columns.flatMap((column) => column.visits);
      const scheduledDate = visit.scheduledDate ? parseISO(visit.scheduledDate) : null;
      const duration = visit.duration ?? selectedVisit?.duration ?? 60;
      const assignedId = visit.assignedTo?.id ?? selectedVisit?.assignedTo?.id;

      if (scheduledDate && assignedId) {
        const start = scheduledDate.getTime();
        const end = start + duration * 60 * 1000;

        const conflict = existingVisits.find((item) => {
          if (selectedVisit && item.id === selectedVisit.id) return false;
          if (item.assignedTo?.id !== assignedId) return false;
          if (item.status === 'cancelled') return false;

          const itemStart = parseISO(item.scheduledDate).getTime();
          const itemEnd = itemStart + item.duration * 60 * 1000;

          return start < itemEnd && end > itemStart;
        });

        if (conflict) {
          alert(`Conflito de agenda com "${conflict.title}" (${format(parseISO(conflict.scheduledDate), 'dd/MM HH:mm')}).`);
          return;
        }
      }

      const assignedUser =
        availableAssignees.find((user) => user.id === (visit.assignedTo?.id || selectedVisit?.assignedTo?.id)) ||
        selectedVisit?.assignedTo;
      const createdByUser = selectedVisit?.createdBy || assignedUser || availableAssignees[0];
      const companyId = selectedVisit?.companyId || assignedUser?.companyId || companies[0]?.id;

      if (!companyId) {
        showError('Erro', 'Nenhuma empresa disponível para vincular a visita.');
        return;
      }

      if (!createdByUser) {
        showError('Erro', 'Nenhum usuário disponível para criar a visita.');
        return;
      }

      const normalizedVisit: Visit = {
        ...(selectedVisit || {
          id: `visit-${Date.now()}`,
          companyId,
          projectId: visit.projectId || '',
          status: 'scheduled',
          reminderSent: false,
          attachments: [],
          checklist: [],
          createdAt: new Date().toISOString(),
          createdBy: createdByUser
        }),
        ...visit,
        assignedTo: assignedUser,
        createdBy: createdByUser,
        duration,
        checklist: visit.checklist ?? selectedVisit?.checklist ?? [],
        attachments: visit.attachments ?? selectedVisit?.attachments ?? [],
        updatedAt: new Date().toISOString()
      } as Visit;

      if (selectedVisit) {
        await updateVisit(selectedVisit.id, normalizedVisit);
        showSuccess('Visita atualizada', 'A visita foi atualizada com sucesso.');
      } else {
        const createPayload: Omit<Visit, 'id' | 'createdAt' | 'updatedAt'> = {
          title: normalizedVisit.title,
          description: normalizedVisit.description,
          companyId: normalizedVisit.companyId,
          projectId: normalizedVisit.projectId,
          clientName: normalizedVisit.clientName,
          clientContact: normalizedVisit.clientContact,
          address: normalizedVisit.address,
          scheduledDate: normalizedVisit.scheduledDate,
          duration: normalizedVisit.duration,
          status: normalizedVisit.status,
          priority: normalizedVisit.priority,
          assignedTo: normalizedVisit.assignedTo,
          createdBy: normalizedVisit.createdBy,
          notes: normalizedVisit.notes,
          checklist: normalizedVisit.checklist,
          attachments: normalizedVisit.attachments,
          location: normalizedVisit.location,
          reminderSent: normalizedVisit.reminderSent,
          completedAt: normalizedVisit.completedAt,
          cancelledAt: normalizedVisit.cancelledAt,
          cancellationReason: normalizedVisit.cancellationReason
        };
        await addVisit(createPayload);
        showSuccess('Visita criada', 'A nova visita foi criada com sucesso.');
      }

      setIsModalOpen(false);
    } catch (error) {
      console.error('Erro ao salvar visita:', error);
      showError('Erro', 'Não foi possível salvar a visita.');
    }
  };

  const handleDeleteVisit = async (visitId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta visita?')) return;

    try {
      await deleteVisit(visitId);
      showSuccess('Visita excluída', 'A visita foi excluída com sucesso.');
    } catch (error) {
      console.error('Erro ao excluir visita:', error);
      showError('Erro', 'Não foi possível excluir a visita.');
    }
  };

  const handleExport = () => {
    showInfo('Exportação', 'Exportação de visitas será implementada na próxima etapa.');
  };

  const updateVisitStatus = async (visitId: string, status: Visit['status']) => {
    try {
      await updateVisit(visitId, { status });
    } catch (error) {
      console.error('Erro ao atualizar status da visita:', error);
      showError('Erro', 'Não foi possível atualizar o status da visita.');
    }
  };

  const handleSendConfirmation = async (visitId: string) => {
    try {
      await updateVisit(visitId, { reminderSent: true });
      showSuccess('Confirmação enviada', 'A confirmação da visita foi marcada como enviada.');
    } catch (error) {
      console.error('Erro ao enviar confirmação:', error);
      showError('Erro', 'Não foi possível enviar a confirmação.');
    }
  };

  const handleRescheduleOverdue = async () => {
    const tomorrowAtNine = new Date();
    tomorrowAtNine.setDate(tomorrowAtNine.getDate() + 1);
    tomorrowAtNine.setHours(9, 0, 0, 0);

    const now = new Date();
    const overdue = visits.filter(
      (visit) =>
        new Date(visit.scheduledDate) < now &&
        visit.status !== 'completed' &&
        visit.status !== 'cancelled'
    );

    if (overdue.length === 0) {
      showInfo('Reagendamento', 'Não há visitas atrasadas para reagendar.');
      return;
    }

    try {
      await Promise.all(
        overdue.map((visit) =>
          updateVisit(visit.id, {
            scheduledDate: tomorrowAtNine.toISOString(),
            status: 'scheduled'
          })
        )
      );
      showSuccess('Reagendamento concluído', `${overdue.length} visita(s) reagendada(s) para amanhã às 09:00.`);
    } catch (error) {
      console.error('Erro ao reagendar visitas atrasadas:', error);
      showError('Erro', 'Não foi possível reagendar todas as visitas atrasadas.');
    }
  };

  const applyVisitFilters = (visit: Visit) => {
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch = !query || [
      visit.title,
      visit.clientName,
      visit.address,
      visit.notes || ''
    ].some((field) => field.toLowerCase().includes(query));

    const visitDate = parseISO(visit.scheduledDate);
    const today = new Date();
    const isOverdue = visitDate < today && visit.status !== 'completed' && visit.status !== 'cancelled';

    const matchesQuickFilter =
      quickFilter === 'all' ||
      (quickFilter === 'today' && isWithinInterval(visitDate, { start: startOfDay(today), end: endOfDay(today) })) ||
      (quickFilter === 'week' && isWithinInterval(visitDate, { start: startOfDay(today), end: endOfDay(addDays(today, 7)) })) ||
      (quickFilter === 'overdue' && isOverdue) ||
      (quickFilter === 'urgent' && visit.priority === 'urgent') ||
      (quickFilter === 'unassigned' && !visit.assignedTo);

    const matchesPriority = !filters.priority || visit.priority === filters.priority;
    const matchesAssigned = !filters.assignedTo || visit.assignedTo?.id === filters.assignedTo;
    const matchesProject = !filters.project || visit.projectId === filters.project;

    const matchesDateRange =
      (!filters.dateRange.start || visitDate >= startOfDay(parseISO(filters.dateRange.start))) &&
      (!filters.dateRange.end || visitDate <= endOfDay(parseISO(filters.dateRange.end)));

    return matchesSearch && matchesQuickFilter && matchesPriority && matchesAssigned && matchesProject && matchesDateRange;
  };

  const allVisits = visits;
  const todayVisits = allVisits.filter((visit) =>
    isWithinInterval(parseISO(visit.scheduledDate), { start: startOfDay(new Date()), end: endOfDay(new Date()) })
  );
  const overdueVisits = allVisits.filter((visit) =>
    parseISO(visit.scheduledDate) < new Date() && visit.status !== 'completed' && visit.status !== 'cancelled'
  );
  const weekVisits = allVisits.filter((visit) =>
    isWithinInterval(parseISO(visit.scheduledDate), { start: startOfDay(new Date()), end: endOfDay(addDays(new Date(), 7)) })
  );
  const unassignedVisits = allVisits.filter((visit) => !visit.assignedTo);

  const filteredColumns = columns.map(column => ({
    ...column,
    visits: column.visits
      .filter(applyVisitFilters)
      .sort((a, b) => parseISO(a.scheduledDate).getTime() - parseISO(b.scheduledDate).getTime())
  }));
  const filteredVisits = filteredColumns.flatMap((column) => column.visits)
    .sort((a, b) => parseISO(a.scheduledDate).getTime() - parseISO(b.scheduledDate).getTime());
  const agendaTodayVisits = filteredVisits.filter((visit) =>
    isWithinInterval(parseISO(visit.scheduledDate), { start: startOfDay(new Date()), end: endOfDay(new Date()) })
  );

  if (loading) return <p>Carregando visitas...</p>;
  if (visitsLoadError) return (
    <div role="alert" className="rounded-xl border border-amber-300 p-5 text-amber-800 dark:text-amber-200">
      Não foi possível carregar as visitas. Confira sua permissão ou tente novamente.
      <button className="ml-3 underline" onClick={() => void refreshData()}>Tentar novamente</button>
    </div>
  );

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-gray-50 via-blue-50/30 to-purple-50/30">
      {/* Header com gradiente */}
      <div className="bg-white/80 backdrop-blur-xl border-b border-gray-200/50 shadow-lg">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg transform hover:scale-105 transition-transform">
                <Calendar className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                  Agendamento de Visitas
                </h1>
                <p className="text-sm text-gray-600 mt-1 flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                  Gerencie suas visitas no estilo Kanban
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={handleExport}
                className="px-4 py-2.5 bg-white border-2 border-gray-200 hover:border-blue-300 rounded-xl flex items-center gap-2 text-gray-700 hover:text-blue-600 transition-all duration-300 hover:shadow-md transform hover:-translate-y-0.5"
              >
                <Download className="w-4 h-4" />
                <span className="font-medium">Exportar</span>
              </button>
              
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`px-4 py-2.5 rounded-xl flex items-center gap-2 font-medium transition-all duration-300 transform hover:-translate-y-0.5 ${
                  showFilters
                    ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/30'
                    : 'bg-white border-2 border-gray-200 hover:border-blue-300 text-gray-700 hover:text-blue-600 hover:shadow-md'
                }`}
              >
                <Filter className="w-4 h-4" />
                <span>Filtros</span>
              </button>
              
              <button
                onClick={handleCreateVisit}
                className="px-5 py-2.5 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-xl flex items-center gap-2 font-medium shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 transition-all duration-300 transform hover:-translate-y-0.5"
              >
                <Plus className="w-5 h-5" />
                <span>Nova Visita</span>
              </button>
            </div>
          </div>

          {/* Search Bar com design melhorado */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 w-5 h-5 transition-colors" />
              <input
                type="text"
                placeholder="🔍 Buscar por título, cliente, endereço..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 bg-white border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 text-gray-700 placeholder-gray-400 shadow-sm hover:shadow-md"
              />
            </div>
            <button
              onClick={handleRescheduleOverdue}
              className="px-4 py-3.5 rounded-xl border-2 border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 transition-all font-medium"
            >
              Reagendar Atrasadas
            </button>
          </div>

          {/* Quick filters */}
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'Todas' },
              { id: 'today', label: 'Hoje' },
              { id: 'week', label: 'Próx. 7 dias' },
              { id: 'overdue', label: 'Atrasadas' },
              { id: 'urgent', label: 'Urgentes' },
              { id: 'unassigned', label: 'Sem Responsável' }
            ].map((option) => (
              <button
                key={option.id}
                onClick={() => setQuickFilter(option.id as typeof quickFilter)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                  quickFilter === option.id
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-white border border-gray-200 text-gray-600 hover:border-blue-300 hover:text-blue-600'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {/* View switcher */}
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              { id: 'kanban', label: 'Kanban' },
              { id: 'calendar', label: 'Calendário' },
              { id: 'agenda', label: 'Agenda do Dia' }
            ].map((view) => (
              <button
                key={view.id}
                onClick={() => setViewMode(view.id as typeof viewMode)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  viewMode === view.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-gray-200 text-gray-600 hover:border-slate-300 hover:text-slate-700'
                }`}
              >
                {view.label}
              </button>
            ))}
          </div>

          {/* Filters Panel com animação */}
          {showFilters && (
            <div className="mt-4 animate-slideDown">
              <VisitFilters
                filters={filters}
                onFiltersChange={setFilters}
                onClose={() => setShowFilters(false)}
              />
            </div>
          )}
        </div>

        {/* Stats Bar */}
        <div className="px-6 pb-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { key: 'today', title: 'Hoje', value: todayVisits.length, icon: Clock3, color: 'from-blue-500 to-blue-600' },
            { key: 'week', title: 'Semana', value: weekVisits.length, icon: Calendar, color: 'from-indigo-500 to-indigo-600' },
            { key: 'overdue', title: 'Atrasadas', value: overdueVisits.length, icon: AlertTriangle, color: 'from-amber-500 to-amber-600' },
            { key: 'unassigned', title: 'Sem Responsável', value: unassignedVisits.length, icon: UserX, color: 'from-slate-500 to-slate-600' }
          ].map((metric, index) => (
            <div
              key={metric.key}
              className="flex-1 bg-white rounded-xl p-3 border-2 border-gray-100 hover:border-gray-200 transition-all duration-300 hover:shadow-md transform hover:-translate-y-0.5"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <metric.icon className="w-5 h-5 text-gray-500" />
                  <span className="text-sm font-medium text-gray-600">{metric.title}</span>
                </div>
                <span className={`px-3 py-1 bg-gradient-to-r ${metric.color} text-white rounded-full text-sm font-bold shadow-md`}>
                  {metric.value}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {viewMode === 'kanban' && (
        <div className="flex-1 p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-5 h-full">
            {filteredColumns.map((column, columnIndex) => (
              <div
                key={column.id}
                className="min-h-0 flex flex-col animate-fadeIn"
                style={{ animationDelay: `${columnIndex * 100}ms` }}
              >
                <div className={`bg-gradient-to-r ${column.color} rounded-t-2xl p-4 shadow-lg`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{column.icon}</span>
                      <div>
                        <h3 className="font-bold text-white text-lg">{column.title}</h3>
                        <p className="text-white/80 text-xs mt-0.5">
                          {column.visits.length} {column.visits.length === 1 ? 'visita' : 'visitas'}
                        </p>
                      </div>
                    </div>
                    <div className="bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
                      <span className="text-white font-bold text-sm">{column.visits.length}</span>
                    </div>
                  </div>
                </div>

                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (dragOverColumnId !== column.id) {
                      setDragOverColumnId(column.id);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverColumnId === column.id) {
                      setDragOverColumnId(null);
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (draggedVisitId && dragSourceColumnId) {
                      void handleMoveVisit(draggedVisitId, dragSourceColumnId, column.id);
                    } else {
                      resetDragState();
                    }
                  }}
                  className={`flex-1 ${column.bgColor} rounded-b-2xl p-3 transition-all duration-300 shadow-lg ${
                    dragOverColumnId === column.id ? 'ring-4 ring-blue-400/50 scale-[1.02]' : ''
                  }`}
                  style={{ minHeight: '600px' }}
                >
                  <div className="space-y-3">
                    {column.visits.map((visit) => (
                      <div
                        key={visit.id}
                        draggable
                        onDragStart={() => {
                          setDraggedVisitId(visit.id);
                          setDragSourceColumnId(column.id);
                          setDragOverColumnId(column.id);
                        }}
                        onDragEnd={resetDragState}
                        className={`transform transition-all duration-200 ${
                          draggedVisitId === visit.id ? 'scale-105 rotate-2 opacity-80' : ''
                        }`}
                      >
                        <VisitCard
                          visit={visit}
                          onEdit={handleEditVisit}
                          onDelete={handleDeleteVisit}
                          isDragging={draggedVisitId === visit.id}
                        />
                      </div>
                    ))}
                  </div>

                  {column.visits.length === 0 && (
                    <div className="text-center text-gray-400 py-16 animate-fadeIn">
                      <div className="w-20 h-20 mx-auto mb-4 bg-white/50 rounded-full flex items-center justify-center">
                        <Calendar className="w-10 h-10 opacity-30" />
                      </div>
                      <p className="text-sm font-medium">Nenhuma visita</p>
                      <p className="text-xs mt-1 opacity-75">Arraste cards para cá</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'calendar' && (
        <div className="flex-1 p-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <Suspense fallback={<div className="py-12 text-center text-sm text-gray-500">Carregando calendario...</div>}>
              <VisitCalendar
                visits={filteredVisits}
                onDateSelect={handleCreateVisitFromDate}
                height={740}
              />
            </Suspense>
          </div>
        </div>
      )}

      {viewMode === 'agenda' && (
        <div className="flex-1 overflow-y-auto p-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Agenda de Hoje</h3>
                <p className="text-sm text-gray-500">
                  {format(new Date(), "EEEE, dd 'de' MMMM", { locale: ptBR })}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-sm font-semibold">
                {agendaTodayVisits.length} compromisso(s)
              </span>
            </div>
            <div className="p-4 space-y-3">
              {agendaTodayVisits.length === 0 && (
                <div className="text-sm text-gray-500 py-8 text-center">Nenhuma visita para hoje com os filtros atuais.</div>
              )}
              {agendaTodayVisits.map((visit) => (
                <div key={visit.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-sm transition-shadow">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm text-gray-500">
                        {format(parseISO(visit.scheduledDate), 'HH:mm')} • {visit.duration} min
                      </p>
                      <h4 className="font-semibold text-gray-900">{visit.title}</h4>
                      <p className="text-sm text-gray-600">{visit.clientName} • {visit.address}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {visit.reminderSent ? (
                          <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-700">Confirmação enviada</span>
                        ) : (
                          <span className="px-2 py-1 text-xs rounded-full bg-slate-100 text-slate-700">Confirmação pendente</span>
                        )}
                        {parseISO(visit.scheduledDate) < new Date() && visit.status !== 'completed' && (
                          <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-700">Atrasada</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!visit.reminderSent && (
                        <button
                          onClick={() => handleSendConfirmation(visit.id)}
                          className="px-3 py-1.5 text-xs rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                        >
                          Enviar confirmação
                        </button>
                      )}
                      {visit.status === 'scheduled' && (
                        <button
                          onClick={() => updateVisitStatus(visit.id, 'confirmed')}
                          className="px-3 py-1.5 text-xs rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                        >
                          Confirmar
                        </button>
                      )}
                      {visit.status === 'confirmed' && (
                        <button
                          onClick={() => updateVisitStatus(visit.id, 'in_progress')}
                          className="px-3 py-1.5 text-xs rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 inline-flex items-center gap-1"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          Iniciar
                        </button>
                      )}
                      {visit.status === 'in_progress' && (
                        <button
                          onClick={() => updateVisitStatus(visit.id, 'completed')}
                          className="px-3 py-1.5 text-xs rounded-lg bg-green-50 text-green-700 hover:bg-green-100 inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Concluir
                        </button>
                      )}
                      {visit.status !== 'completed' && visit.status !== 'cancelled' && (
                        <button
                          onClick={() => updateVisitStatus(visit.id, 'cancelled')}
                          className="px-3 py-1.5 text-xs rounded-lg bg-red-50 text-red-700 hover:bg-red-100 inline-flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Cancelar
                        </button>
                      )}
                      <button
                        onClick={() => handleEditVisit(visit)}
                        className="px-3 py-1.5 text-xs rounded-lg border border-gray-300 text-gray-700 hover:border-gray-400"
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <Suspense fallback={<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 text-white">Carregando visita...</div>}>
          <VisitModal
            visit={selectedVisit}
            onSave={handleSaveVisit}
            onClose={() => setIsModalOpen(false)}
            defaultScheduledDate={prefilledDate}
            assignees={availableAssignees}
          />
        </Suspense>
      )}
    </div>
  );
}
