import React, { useMemo, useState } from 'react';
import {
  addDays,
  addMonths,
  addWeeks,
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AlertCircle, Calendar as CalendarIcon, CheckCircle, Clock, MapPin, User, XCircle } from 'lucide-react';
import { Visit, CalendarEvent } from '../../types';
import { visitsToCalendarEvents } from '../../lib/visitReportUtils';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

type CalendarView = 'month' | 'week' | 'day';

interface VisitCalendarProps {
  visits: Visit[];
  onVisitClick?: (visit: Visit) => void;
  onDateSelect?: (date: Date) => void;
  height?: number;
  defaultView?: CalendarView;
}

const WEEKDAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab', 'Dom'];

const VisitCalendar: React.FC<VisitCalendarProps> = ({
  visits,
  onVisitClick,
  onDateSelect,
  height = 600,
  defaultView = 'month'
}) => {
  const [currentView, setCurrentView] = useState<CalendarView>(defaultView);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);
  const [showVisitModal, setShowVisitModal] = useState(false);

  const events: CalendarEvent[] = useMemo(() => visitsToCalendarEvents(visits), [visits]);

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentDate), { locale: ptBR, weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentDate), { locale: ptBR, weekStartsOn: 1 });
    const days: Date[] = [];

    for (let day = start; day <= end; day = addDays(day, 1)) {
      days.push(day);
    }

    return days;
  }, [currentDate]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(currentDate, { locale: ptBR, weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, index) => addDays(start, index));
  }, [currentDate]);

  const visibleEvents = useMemo(() => {
    if (currentView === 'day') {
      return events.filter((event) => isSameDay(event.start, currentDate));
    }

    if (currentView === 'week') {
      const start = startOfDay(weekDays[0]);
      const end = endOfDay(weekDays[6]);
      return events.filter((event) => isWithinInterval(event.start, { start, end }));
    }

    return events;
  }, [currentDate, currentView, events, weekDays]);

  const getStatusColor = (status: Visit['status']) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'confirmed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'completed':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: Visit['status']) => {
    switch (status) {
      case 'scheduled':
        return <CalendarIcon className="h-3 w-3" />;
      case 'confirmed':
      case 'completed':
        return <CheckCircle className="h-3 w-3" />;
      case 'in_progress':
        return <Clock className="h-3 w-3" />;
      case 'cancelled':
        return <XCircle className="h-3 w-3" />;
      default:
        return <AlertCircle className="h-3 w-3" />;
    }
  };

  const openVisit = (visit: Visit) => {
    setSelectedVisit(visit);
    setShowVisitModal(true);
    onVisitClick?.(visit);
  };

  const navigate = (direction: 'prev' | 'next' | 'today') => {
    if (direction === 'today') {
      setCurrentDate(new Date());
      return;
    }

    if (currentView === 'month') {
      setCurrentDate((prev) => addMonths(prev, direction === 'next' ? 1 : -1));
      return;
    }

    if (currentView === 'week') {
      setCurrentDate((prev) => addWeeks(prev, direction === 'next' ? 1 : -1));
      return;
    }

    setCurrentDate((prev) => addDays(prev, direction === 'next' ? 1 : -1));
  };

  const getToolbarLabel = () => {
    if (currentView === 'month') {
      return format(currentDate, 'MMMM yyyy', { locale: ptBR });
    }

    if (currentView === 'week') {
      return `${format(weekDays[0], 'dd MMM', { locale: ptBR })} - ${format(weekDays[6], 'dd MMM yyyy', { locale: ptBR })}`;
    }

    return format(currentDate, "EEEE, dd 'de' MMMM", { locale: ptBR });
  };

  const renderVisitPill = (visit: Visit, compact = false) => (
    <button
      key={visit.id}
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        openVisit(visit);
      }}
      className={`w-full rounded border px-2 py-1 text-left text-xs transition-opacity hover:opacity-80 ${getStatusColor(visit.status)} ${compact ? 'truncate' : ''}`}
    >
      <div className="flex items-center gap-1">
        {getStatusIcon(visit.status)}
        <span className="truncate font-medium">{visit.title}</span>
      </div>
      {!compact && <div className="truncate opacity-75">{visit.clientName}</div>}
    </button>
  );

  const renderMonthView = () => (
    <div className="grid grid-cols-7 border-t border-l border-gray-200">
      {WEEKDAY_LABELS.map((label) => (
        <div key={label} className="border-r border-b border-gray-200 bg-gray-50 px-2 py-3 text-center text-sm font-semibold text-gray-600">
          {label}
        </div>
      ))}

      {monthDays.map((day) => {
        const dayVisits = visits
          .filter((visit) => isSameDay(parseISO(visit.scheduledDate), day))
          .sort((a, b) => parseISO(a.scheduledDate).getTime() - parseISO(b.scheduledDate).getTime());

        return (
          <button
            key={day.toISOString()}
            type="button"
            onClick={() => onDateSelect?.(day)}
            className={`min-h-[140px] border-r border-b border-gray-200 p-2 text-left align-top transition-colors hover:bg-blue-50 ${
              isSameMonth(day, currentDate) ? 'bg-white' : 'bg-gray-50 text-gray-400'
            }`}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className={`text-sm font-semibold ${isSameDay(day, new Date()) ? 'rounded-full bg-blue-600 px-2 py-0.5 text-white' : ''}`}>
                {format(day, 'd')}
              </span>
              {dayVisits.length > 0 && (
                <span className="text-[11px] font-medium text-blue-600">
                  {dayVisits.length} visita{dayVisits.length > 1 ? 's' : ''}
                </span>
              )}
            </div>

            <div className="space-y-1">
              {dayVisits.slice(0, 3).map((visit) => renderVisitPill(visit, true))}
              {dayVisits.length > 3 && (
                <div className="px-1 text-[11px] font-medium text-gray-500">
                  +{dayVisits.length - 3} mais
                </div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );

  const renderWeekView = () => (
    <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-7">
      {weekDays.map((day) => {
        const dayVisits = visibleEvents
          .map((event) => event.resource as Visit)
          .filter((visit) => isSameDay(parseISO(visit.scheduledDate), day))
          .sort((a, b) => parseISO(a.scheduledDate).getTime() - parseISO(b.scheduledDate).getTime());

        return (
          <button
            key={day.toISOString()}
            type="button"
            onClick={() => onDateSelect?.(day)}
            className="min-h-[220px] rounded-2xl border border-gray-200 bg-white p-3 text-left shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50"
          >
            <div className="mb-3 border-b border-gray-100 pb-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {format(day, 'EEE', { locale: ptBR })}
              </div>
              <div className="text-lg font-bold text-gray-900">{format(day, 'dd')}</div>
            </div>

            <div className="space-y-2">
              {dayVisits.length === 0 && (
                <div className="pt-8 text-center text-sm text-gray-400">Sem visitas</div>
              )}
              {dayVisits.map((visit) => (
                <div key={visit.id} className="space-y-1">
                  <div className="text-[11px] font-semibold text-gray-500">
                    {format(parseISO(visit.scheduledDate), 'HH:mm')}
                  </div>
                  {renderVisitPill(visit)}
                </div>
              ))}
            </div>
          </button>
        );
      })}
    </div>
  );

  const renderDayView = () => {
    const dayVisits = visibleEvents
      .map((event) => event.resource as Visit)
      .sort((a, b) => parseISO(a.scheduledDate).getTime() - parseISO(b.scheduledDate).getTime());

    return (
      <div className="p-4">
        <div className="mb-4 rounded-2xl border border-gray-200 bg-gray-50 p-4">
          <div className="text-sm font-semibold uppercase tracking-wide text-gray-500">Dia selecionado</div>
          <div className="text-2xl font-bold text-gray-900">
            {format(currentDate, "EEEE, dd 'de' MMMM", { locale: ptBR })}
          </div>
        </div>

        <div className="space-y-3">
          {dayVisits.length === 0 && (
            <button
              type="button"
              onClick={() => onDateSelect?.(currentDate)}
              className="w-full rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500"
            >
              Nenhuma visita neste dia. Clique para criar uma nova.
            </button>
          )}

          {dayVisits.map((visit) => (
            <button
              key={visit.id}
              type="button"
              onClick={() => openVisit(visit)}
              className="w-full rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="mb-2 flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-blue-600">
                    {format(parseISO(visit.scheduledDate), 'HH:mm')} • {visit.duration} min
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">{visit.title}</h3>
                </div>
                <span className={`rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(visit.status)}`}>
                  {visit.status}
                </span>
              </div>

              <div className="space-y-1 text-sm text-gray-600">
                <div>{visit.clientName}</div>
                <div>{visit.address}</div>
                {visit.assignedTo && <div>Responsável: {visit.assignedTo.name}</div>}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="visit-calendar" style={{ minHeight: height }}>
      <div className="flex items-center justify-between border-b bg-white p-4">
        <div className="flex items-center gap-4">
          <Button variant="secondary" size="sm" onClick={() => navigate('today')}>
            Hoje
          </Button>
          <div className="flex gap-1">
            <Button variant="secondary" size="sm" onClick={() => navigate('prev')}>
              ‹
            </Button>
            <Button variant="secondary" size="sm" onClick={() => navigate('next')}>
              ›
            </Button>
          </div>
        </div>

        <h2 className="text-lg font-semibold capitalize text-gray-900">{getToolbarLabel()}</h2>

        <div className="flex gap-1">
          {(['month', 'week', 'day'] as CalendarView[]).map((view) => (
            <Button
              key={view}
              variant={currentView === view ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setCurrentView(view)}
            >
              {view === 'month' ? 'Mês' : view === 'week' ? 'Semana' : 'Dia'}
            </Button>
          ))}
        </div>
      </div>

      {currentView === 'month' && renderMonthView()}
      {currentView === 'week' && renderWeekView()}
      {currentView === 'day' && renderDayView()}

      {showVisitModal && selectedVisit && (
        <Modal
          isOpen={showVisitModal}
          onClose={() => setShowVisitModal(false)}
          title="Detalhes da Visita"
        >
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{selectedVisit.title}</h3>
              <p className="text-sm text-gray-600">{selectedVisit.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <User className="h-4 w-4" />
                  <span>{selectedVisit.clientName}</span>
                </div>
                {selectedVisit.clientContact && (
                  <div className="ml-6 text-sm text-gray-500">{selectedVisit.clientContact}</div>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Clock className="h-4 w-4" />
                  <span>{format(parseISO(selectedVisit.scheduledDate), 'dd/MM/yyyy HH:mm')}</span>
                </div>
                <div className="ml-6 text-sm text-gray-500">Duração: {selectedVisit.duration} min</div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-sm text-gray-600">
              <MapPin className="h-4 w-4" />
              <span>{selectedVisit.address}</span>
            </div>

            <div className="flex gap-2">
              <span className={`rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(selectedVisit.status)}`}>
                {selectedVisit.status}
              </span>
              <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                selectedVisit.priority === 'low'
                  ? 'bg-gray-100 text-gray-800'
                  : selectedVisit.priority === 'medium'
                    ? 'bg-blue-100 text-blue-800'
                    : selectedVisit.priority === 'high'
                      ? 'bg-orange-100 text-orange-800'
                      : 'bg-red-100 text-red-800'
              }`}>
                {selectedVisit.priority}
              </span>
            </div>

            {selectedVisit.assignedTo && (
              <div className="text-sm text-gray-600">Responsável: {selectedVisit.assignedTo.name}</div>
            )}

            {selectedVisit.notes && (
              <div>
                <h4 className="mb-1 text-sm font-medium text-gray-900">Observações</h4>
                <p className="text-sm text-gray-600">{selectedVisit.notes}</p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default VisitCalendar;
