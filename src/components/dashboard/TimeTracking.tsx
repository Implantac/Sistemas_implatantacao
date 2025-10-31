import React, { useState, useEffect } from 'react';
import { Play, Pause, Square, Clock, BarChart3, Calendar, User } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface TimeEntry {
  id: string;
  taskId: string;
  taskName: string;
  userId: string;
  userName: string;
  startTime: string;
  endTime?: string;
  duration: number;
  description: string;
  billable: boolean;
}

export const TimeTracking: React.FC = () => {
  const { showSuccess, showInfo } = useToast();
  const [isTracking, setIsTracking] = useState(false);
  const [currentSession, setCurrentSession] = useState<{
    taskId: string;
    taskName: string;
    startTime: Date;
    elapsed: number;
  } | null>(null);
  const [timeEntries] = useState<TimeEntry[]>([
    {
      id: '1',
      taskId: '1',
      taskName: 'Migração de dados financeiros',
      userId: '2',
      userName: 'João Santos',
      startTime: '2024-03-10T09:00:00Z',
      endTime: '2024-03-10T12:30:00Z',
      duration: 210, // minutes
      description: 'Trabalho na migração de dados do sistema legado',
      billable: true
    },
    {
      id: '2',
      taskId: '2',
      taskName: 'Configuração módulo RH',
      userId: '3',
      userName: 'Ana Costa',
      startTime: '2024-03-10T14:00:00Z',
      endTime: '2024-03-10T17:00:00Z',
      duration: 180,
      description: 'Configuração inicial do módulo de recursos humanos',
      billable: true
    }
  ]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isTracking && currentSession) {
      interval = setInterval(() => {
        setCurrentSession(prev => {
          if (!prev) return null;
          const elapsed = Math.floor((Date.now() - prev.startTime.getTime()) / 1000);
          return { ...prev, elapsed };
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTracking, currentSession]);

  const startTracking = (taskId: string, taskName: string) => {
    setCurrentSession({
      taskId,
      taskName,
      startTime: new Date(),
      elapsed: 0
    });
    setIsTracking(true);
    showInfo('Timer Iniciado', `Iniciando cronômetro para: ${taskName}`);
  };

  const pauseTracking = () => {
    setIsTracking(false);
    showInfo('Timer Pausado', 'Cronômetro pausado');
  };

  const stopTracking = () => {
    if (currentSession) {
      const duration = Math.floor(currentSession.elapsed / 60); // Convert to minutes
      showSuccess('Tempo Registrado', `${duration} minutos registrados para: ${currentSession.taskName}`);
    }
    setIsTracking(false);
    setCurrentSession(null);
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const totalHours = timeEntries.reduce((sum, entry) => sum + entry.duration, 0);
  const billableHours = timeEntries.filter(e => e.billable).reduce((sum, entry) => sum + entry.duration, 0);

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl shadow-lg">
          <Clock className="h-6 w-6 text-white" />
        </div>
        <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          Controle de Tempo
        </h3>
      </div>

      {/* Current Session */}
      {currentSession && (
        <div className="bg-gradient-to-r from-accent/10 to-accent/5 border-2 border-accent/30 rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-lg font-semibold text-primary dark:text-white mb-2">
                {currentSession.taskName}
              </h4>
              <div className="text-3xl font-bold text-accent">
                {formatTime(currentSession.elapsed)}
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              {isTracking ? (
                <button
                  onClick={pauseTracking}
                  className="bg-yellow-500 text-white p-3 rounded-xl hover:bg-yellow-600 transition-colors"
                >
                  <Pause size={20} />
                </button>
              ) : (
                <button
                  onClick={() => setIsTracking(true)}
                  className="bg-green-500 text-white p-3 rounded-xl hover:bg-green-600 transition-colors"
                >
                  <Play size={20} />
                </button>
              )}
              <button
                onClick={stopTracking}
                className="bg-red-500 text-white p-3 rounded-xl hover:bg-red-600 transition-colors"
              >
                <Square size={20} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Start */}
      {!currentSession && (
        <div className="bg-gray-50 dark:bg-gray-700 p-6 rounded-xl mb-6">
          <h4 className="text-lg font-semibold text-primary dark:text-white mb-4">Iniciar Cronômetro</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => startTracking('1', 'Migração de dados financeiros')}
              className="p-4 bg-white dark:bg-gray-600 border border-gray-200 dark:border-gray-500 rounded-lg hover:border-accent hover:bg-accent-light dark:hover:bg-gray-500 transition-all text-left"
            >
              <div className="font-medium text-primary dark:text-white">Migração de dados financeiros</div>
              <div className="text-sm text-gray-600 dark:text-gray-300">Hospital Santa Maria</div>
            </button>
            <button
              onClick={() => startTracking('3', 'Treinamento usuários finais')}
              className="p-4 bg-white dark:bg-gray-600 border border-gray-200 dark:border-gray-500 rounded-lg hover:border-accent hover:bg-accent-light dark:hover:bg-gray-500 transition-all text-left"
            >
              <div className="font-medium text-primary dark:text-white">Treinamento usuários finais</div>
              <div className="text-sm text-gray-600 dark:text-gray-300">Hospital Santa Maria</div>
            </button>
          </div>
        </div>
      )}

      {/* Time Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-xl border border-blue-200 dark:border-blue-700">
          <div className="flex items-center space-x-3">
            <BarChart3 size={24} className="text-blue-600" />
            <div>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                {formatDuration(totalHours)}
              </div>
              <div className="text-sm text-blue-700 dark:text-blue-300">Total Registrado</div>
            </div>
          </div>
        </div>

        <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-xl border border-green-200 dark:border-green-700">
          <div className="flex items-center space-x-3">
            <Clock size={24} className="text-green-600" />
            <div>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">
                {formatDuration(billableHours)}
              </div>
              <div className="text-sm text-green-700 dark:text-green-300">Horas Faturáveis</div>
            </div>
          </div>
        </div>

        <div className="bg-purple-50 dark:bg-purple-900/20 p-6 rounded-xl border border-purple-200 dark:border-purple-700">
          <div className="flex items-center space-x-3">
            <User size={24} className="text-purple-600" />
            <div>
              <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">
                {Math.round((billableHours / totalHours) * 100)}%
              </div>
              <div className="text-sm text-purple-700 dark:text-purple-300">Taxa Faturável</div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Time Entries */}
      <div>
        <h4 className="text-lg font-semibold text-primary dark:text-white mb-4">Registros Recentes</h4>
        <div className="space-y-3">
          {timeEntries.map((entry) => (
            <div key={entry.id} className="bg-white/80 dark:bg-gray-700/80 p-4 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h5 className="font-medium text-primary dark:text-white">{entry.taskName}</h5>
                    {entry.billable && (
                      <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                        Faturável
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-300">
                    <div className="flex items-center space-x-1">
                      <User size={14} />
                      <span>{entry.userName}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Calendar size={14} />
                      <span>{new Date(entry.startTime).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Clock size={14} />
                      <span>{formatDuration(entry.duration)}</span>
                    </div>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="text-lg font-bold text-primary dark:text-white">
                    {formatDuration(entry.duration)}
                  </div>
                  <div className="text-xs text-gray-500">
                    {new Date(entry.startTime).toLocaleTimeString('pt-BR', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })} - {entry.endTime && new Date(entry.endTime).toLocaleTimeString('pt-BR', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};