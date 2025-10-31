import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Plus, Clock, MapPin } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  type: 'meeting' | 'deadline' | 'milestone' | 'training';
  description?: string;
  location?: string;
}

export const Calendar: React.FC = () => {
  const { showInfo } = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');

  const events: CalendarEvent[] = [
    {
      id: '1',
      title: 'Reunião de Alinhamento',
      date: '2024-03-15',
      time: '09:00',
      type: 'meeting',
      description: 'Reunião semanal de alinhamento do projeto',
      location: 'Sala de Reuniões Virtual'
    },
    {
      id: '2',
      title: 'Entrega Módulo RH',
      date: '2024-03-18',
      time: '17:00',
      type: 'deadline',
      description: 'Prazo final para entrega do módulo de RH'
    },
    {
      id: '3',
      title: 'Treinamento Usuários',
      date: '2024-03-20',
      time: '14:00',
      type: 'training',
      description: 'Treinamento para usuários finais do sistema',
      location: 'Hospital Santa Maria'
    },
    {
      id: '4',
      title: 'Marco: 75% Concluído',
      date: '2024-03-22',
      time: '00:00',
      type: 'milestone',
      description: 'Marco de 75% de conclusão do projeto'
    }
  ];

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const getEventTypeColor = (type: CalendarEvent['type']) => {
    switch (type) {
      case 'meeting':
        return 'bg-blue-500 text-white';
      case 'deadline':
        return 'bg-red-500 text-white';
      case 'milestone':
        return 'bg-purple-500 text-white';
      case 'training':
        return 'bg-green-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  const getEventsForDate = (date: number) => {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
    return events.filter(event => event.date === dateStr);
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(prev.getMonth() - 1);
      } else {
        newDate.setMonth(prev.getMonth() + 1);
      }
      return newDate;
    });
  };

  const renderMonthView = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const days = [];

    // Empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-24"></div>);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dayEvents = getEventsForDate(day);
      const isToday = new Date().getDate() === day && 
                     new Date().getMonth() === currentDate.getMonth() && 
                     new Date().getFullYear() === currentDate.getFullYear();

      days.push(
        <div
          key={day}
          className={`h-24 border border-gray-200 dark:border-gray-600 p-2 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
            isToday ? 'bg-accent-light border-accent' : ''
          }`}
          onClick={() => setSelectedDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day))}
        >
          <div className={`text-sm font-medium mb-1 ${isToday ? 'text-accent' : 'text-gray-900 dark:text-white'}`}>
            {day}
          </div>
          <div className="space-y-1">
            {dayEvents.slice(0, 2).map((event) => (
              <div
                key={event.id}
                className={`text-xs px-2 py-1 rounded truncate ${getEventTypeColor(event.type)}`}
                title={event.title}
              >
                {event.title}
              </div>
            ))}
            {dayEvents.length > 2 && (
              <div className="text-xs text-gray-500">+{dayEvents.length - 2} mais</div>
            )}
          </div>
        </div>
      );
    }

    return days;
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg">
            <CalendarIcon className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Calendário de Eventos
          </h3>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            {['month', 'week', 'day'].map((viewType) => (
              <button
                key={viewType}
                onClick={() => setView(viewType as any)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  view === viewType
                    ? 'bg-accent text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {viewType === 'month' ? 'Mês' : viewType === 'week' ? 'Semana' : 'Dia'}
              </button>
            ))}
          </div>
          
          <button
            onClick={() => showInfo('Evento', 'Criando novo evento...')}
            className="bg-accent text-white px-4 py-2 rounded-lg hover:bg-accent-dark transition-colors flex items-center space-x-2"
          >
            <Plus size={16} />
            <span>Novo Evento</span>
          </button>
        </div>
      </div>

      {/* Calendar Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigateMonth('prev')}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <h4 className="text-xl font-bold text-primary dark:text-white">
            {currentDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
          </h4>
          <button
            onClick={() => navigateMonth('next')}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <ChevronRight size={20} />
          </button>
        </div>
        
        <button
          onClick={() => setCurrentDate(new Date())}
          className="text-accent hover:text-accent-dark font-medium text-sm"
        >
          Hoje
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1 mb-4">
        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
          <div key={day} className="p-3 text-center text-sm font-semibold text-gray-600 dark:text-gray-300">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {renderMonthView()}
      </div>

      {/* Event Legend */}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Legenda:</span>
        {[
          { type: 'meeting', label: 'Reuniões' },
          { type: 'deadline', label: 'Prazos' },
          { type: 'milestone', label: 'Marcos' },
          { type: 'training', label: 'Treinamentos' }
        ].map((item) => (
          <div key={item.type} className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded ${getEventTypeColor(item.type as CalendarEvent['type'])}`} />
            <span className="text-sm text-gray-600 dark:text-gray-300">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};