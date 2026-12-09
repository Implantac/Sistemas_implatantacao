import React from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  Phone, 
  Edit, 
  Trash2, 
  CheckCircle2,
  AlertCircle,
  Paperclip
} from 'lucide-react';
import { Visit } from '../../types';
import { differenceInMinutes, format, isToday, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface VisitCardProps {
  visit: Visit;
  onEdit: (visit: Visit) => void;
  onDelete: (visitId: string) => void;
  isDragging?: boolean;
}

const priorityColors = {
  low: 'bg-gray-100 text-gray-700 border-gray-300',
  medium: 'bg-blue-100 text-blue-700 border-blue-300',
  high: 'bg-orange-100 text-orange-700 border-orange-300',
  urgent: 'bg-red-100 text-red-700 border-red-300'
};

const priorityLabels = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
  urgent: 'Urgente'
};

export default function VisitCard({ visit, onEdit, onDelete, isDragging }: VisitCardProps) {
  const completedTasks = visit.checklist.filter(item => item.completed).length;
  const totalTasks = visit.checklist.length;
  const progress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
  const visitDate = new Date(visit.scheduledDate);
  const hasValidVisitDate = isValid(visitDate);
  const minutesToVisit = hasValidVisitDate ? differenceInMinutes(visitDate, new Date()) : null;
  const isOverdue =
    hasValidVisitDate &&
    minutesToVisit !== null &&
    minutesToVisit < 0 &&
    visit.status !== 'completed' &&
    visit.status !== 'cancelled';
  const isDueToday = hasValidVisitDate && minutesToVisit !== null && minutesToVisit >= 0 && isToday(visitDate);

  const sla = !hasValidVisitDate
    ? { label: 'Sem data válida', className: 'bg-gray-100 text-gray-700 border-gray-300' }
    : isOverdue
      ? { label: 'Atrasada', className: 'bg-red-100 text-red-700 border-red-300' }
      : isDueToday
        ? { label: 'Hoje', className: 'bg-amber-100 text-amber-700 border-amber-300' }
        : { label: 'No prazo', className: 'bg-emerald-100 text-emerald-700 border-emerald-300' };

  return (
    <div
      className={`bg-white rounded-lg border-2 border-gray-200 p-4 cursor-pointer hover:shadow-lg transition-shadow ${
        isDragging ? 'shadow-2xl rotate-2' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h4 className="font-semibold text-gray-900 mb-1 line-clamp-2">
            {visit.title}
          </h4>
          <div className="flex flex-wrap gap-1">
            <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium border ${priorityColors[visit.priority]}`}>
              {priorityLabels[visit.priority]}
            </span>
            <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium border ${sla.className}`}>
              {sla.label}
            </span>
            {visit.reminderSent && (
              <span className="inline-block px-2 py-1 rounded-full text-xs font-medium border bg-blue-100 text-blue-700 border-blue-300">
                Confirmação Enviada
              </span>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-1 ml-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(visit);
            }}
            className="p-1 hover:bg-gray-100 rounded transition-colors"
            title="Editar"
          >
            <Edit className="w-4 h-4 text-gray-600" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(visit.id);
            }}
            className="p-1 hover:bg-red-50 rounded transition-colors"
            title="Excluir"
          >
            <Trash2 className="w-4 h-4 text-red-600" />
          </button>
        </div>
      </div>

      {/* Client Info */}
      <div className="space-y-2 mb-3">
        <div className="flex items-center gap-2 text-sm text-gray-700">
          <User className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <span className="truncate">{visit.clientName}</span>
        </div>
        
        {visit.clientContact && (
          <div className="flex items-center gap-2 text-sm text-gray-700">
            <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <span className="truncate">{visit.clientContact}</span>
          </div>
        )}
        
        <div className="flex items-center gap-2 text-sm text-gray-700">
          <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <span className="truncate">{visit.address}</span>
        </div>
      </div>

      {/* Date and Time */}
      <div className="flex items-center gap-4 mb-3 text-sm">
        <div className="flex items-center gap-1 text-gray-600">
          <Calendar className="w-4 h-4" />
          <span>{hasValidVisitDate ? format(visitDate, 'dd/MM/yyyy', { locale: ptBR }) : 'Data inválida'}</span>
        </div>
        <div className="flex items-center gap-1 text-gray-600">
          <Clock className="w-4 h-4" />
          <span>{hasValidVisitDate ? format(visitDate, 'HH:mm', { locale: ptBR }) : '--:--'}</span>
        </div>
      </div>

      {/* Assigned To */}
      {visit.assignedTo && (
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-medium">
            {visit.assignedTo.name.charAt(0).toUpperCase()}
          </div>
          <span className="text-sm text-gray-700">{visit.assignedTo.name}</span>
        </div>
      )}

      {/* Checklist Progress */}
      {totalTasks > 0 && (
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Checklist
            </span>
            <span>{completedTasks}/{totalTasks}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-500 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Attachments */}
      {visit.attachments.length > 0 && (
        <div className="flex items-center gap-1 text-xs text-gray-600">
          <Paperclip className="w-3 h-3" />
          <span>{visit.attachments.length} anexo(s)</span>
        </div>
      )}

      {/* Notes Preview */}
      {visit.notes && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <p className="text-xs text-gray-600 line-clamp-2">
            {visit.notes}
          </p>
        </div>
      )}

      {/* Warning for overdue */}
      {isOverdue && (
        <div className="mt-3 flex items-center gap-1 text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded">
          <AlertCircle className="w-3 h-3" />
          <span>Atrasada</span>
        </div>
      )}
    </div>
  );
}
