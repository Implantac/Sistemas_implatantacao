import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Calendar, Clock, MapPin, User, FileText, Paperclip } from 'lucide-react';
import { Visit, ChecklistItem, User as AppUser } from '../../types';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import VisitAttachments from './VisitAttachments';
import { useData } from '../../contexts/DataContext';

interface VisitModalProps {
  visit: Visit | null;
  onSave: (visit: Partial<Visit>) => void;
  onClose: () => void;
  defaultScheduledDate?: Date | null;
  assignees?: AppUser[];
}

export default function VisitModal({ visit, onSave, onClose, defaultScheduledDate, assignees = [] }: VisitModalProps) {
  const { uploadVisitAttachments, deleteVisitAttachment } = useData();
  const getDefaultDateTime = () => {
    const now = new Date();
    now.setMinutes(Math.ceil(now.getMinutes() / 15) * 15, 0, 0);
    if (now.getHours() >= 18) {
      now.setDate(now.getDate() + 1);
      now.setHours(9, 0, 0, 0);
    }
    return now;
  };

  const initialDate = getDefaultDateTime();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    clientName: '',
    clientContact: '',
    address: '',
    scheduledDate: initialDate.toISOString().split('T')[0],
    scheduledTime: initialDate.toTimeString().slice(0, 5),
    duration: 60,
    priority: 'medium' as Visit['priority'],
    notes: '',
    assignedTo: '',
  });

  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [newChecklistItem, setNewChecklistItem] = useState('');

  useEffect(() => {
    if (visit) {
      const date = new Date(visit.scheduledDate);
      setFormData({
        title: visit.title,
        description: visit.description || '',
        clientName: visit.clientName,
        clientContact: visit.clientContact || '',
        address: visit.address,
        scheduledDate: date.toISOString().split('T')[0],
        scheduledTime: date.toTimeString().slice(0, 5),
        duration: visit.duration,
        priority: visit.priority,
        notes: visit.notes || '',
        assignedTo: visit.assignedTo?.id || '',
      });
      setChecklist(visit.checklist || []);
    }
  }, [visit]);

  useEffect(() => {
    if (!visit && defaultScheduledDate) {
      setFormData((previous) => ({
        ...previous,
        scheduledDate: defaultScheduledDate.toISOString().split('T')[0],
        scheduledTime: defaultScheduledDate.toTimeString().slice(0, 5),
      }));
    }
  }, [defaultScheduledDate, visit]);

  const applyQuickSlot = (slot: 'today_pm' | 'tomorrow_morning' | 'next_week') => {
    const base = new Date();
    if (slot === 'today_pm') {
      base.setHours(14, 0, 0, 0);
    }
    if (slot === 'tomorrow_morning') {
      base.setDate(base.getDate() + 1);
      base.setHours(9, 0, 0, 0);
    }
    if (slot === 'next_week') {
      base.setDate(base.getDate() + 7);
      base.setHours(9, 0, 0, 0);
    }

    setFormData((previous) => ({
      ...previous,
      scheduledDate: base.toISOString().split('T')[0],
      scheduledTime: base.toTimeString().slice(0, 5),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const scheduledDateTime = new Date(`${formData.scheduledDate}T${formData.scheduledTime}`);
    
    const visitData: Partial<Visit> = {
      title: formData.title,
      description: formData.description,
      clientName: formData.clientName,
      clientContact: formData.clientContact,
      address: formData.address,
      scheduledDate: scheduledDateTime.toISOString(),
      duration: formData.duration,
      priority: formData.priority,
      notes: formData.notes,
      checklist: checklist,
      assignedTo: assignees.find((user) => user.id === formData.assignedTo),
    };

    onSave(visitData);
  };

  const handleAddChecklistItem = () => {
    if (newChecklistItem.trim()) {
      setChecklist([
        ...checklist,
        {
          id: Date.now().toString(),
          text: newChecklistItem.trim(),
          completed: false
        }
      ]);
      setNewChecklistItem('');
    }
  };

  const handleToggleChecklistItem = (id: string) => {
    setChecklist(checklist.map(item =>
      item.id === id ? { ...item, completed: !item.completed } : item
    ));
  };

  const handleRemoveChecklistItem = (id: string) => {
    setChecklist(checklist.filter(item => item.id !== id));
  };

  return (
    <Modal isOpen={true} onClose={onClose} title={visit ? 'Editar Visita' : 'Nova Visita'}>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Título *
          </label>
          <input
            type="text"
            required
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Ex: Visita Técnica - Empresa ABC"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Descrição
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Descreva o objetivo da visita..."
          />
        </div>

        {/* Client Info */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <User className="w-4 h-4 inline mr-1" />
              Nome do Cliente *
            </label>
            <input
              type="text"
              required
              value={formData.clientName}
              onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Empresa ABC Ltda"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Contato
            </label>
            <input
              type="text"
              value={formData.clientContact}
              onChange={(e) => setFormData({ ...formData, clientContact: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="(11) 98765-4321"
            />
          </div>
        </div>

        {/* Address */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <MapPin className="w-4 h-4 inline mr-1" />
            Endereço *
          </label>
          <input
            type="text"
            required
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Rua das Flores, 123 - São Paulo/SP"
          />
        </div>

        {/* Date, Time and Duration */}
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <Calendar className="w-4 h-4 inline mr-1" />
              Data *
            </label>
            <input
              type="date"
              required
              value={formData.scheduledDate}
              onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <Clock className="w-4 h-4 inline mr-1" />
              Horário *
            </label>
            <input
              type="time"
              required
              value={formData.scheduledTime}
              onChange={(e) => setFormData({ ...formData, scheduledTime: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Duração (min)
            </label>
            <input
              type="number"
              min="15"
              step="15"
              value={formData.duration}
              onChange={(e) => setFormData({ ...formData, duration: Number(e.target.value) || 15 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-gray-600">Atalhos de agendamento</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyQuickSlot('today_pm')}
              className="px-3 py-1.5 text-xs rounded-full border border-gray-300 hover:border-blue-400 hover:text-blue-600 transition-colors"
            >
              Hoje 14:00
            </button>
            <button
              type="button"
              onClick={() => applyQuickSlot('tomorrow_morning')}
              className="px-3 py-1.5 text-xs rounded-full border border-gray-300 hover:border-blue-400 hover:text-blue-600 transition-colors"
            >
              Amanhã 09:00
            </button>
            <button
              type="button"
              onClick={() => applyQuickSlot('next_week')}
              className="px-3 py-1.5 text-xs rounded-full border border-gray-300 hover:border-blue-400 hover:text-blue-600 transition-colors"
            >
              Próx. Semana 09:00
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-gray-600">Duração rápida</p>
          <div className="flex flex-wrap gap-2">
            {[30, 60, 90, 120].map((duration) => (
              <button
                key={duration}
                type="button"
                onClick={() => setFormData((previous) => ({ ...previous, duration }))}
                className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
                  formData.duration === duration
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 hover:border-blue-400 hover:text-blue-600'
                }`}
              >
                {duration} min
              </button>
            ))}
          </div>
        </div>

        {/* Priority */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Prioridade
          </label>
          <select
            value={formData.priority}
            onChange={(e) => setFormData({ ...formData, priority: e.target.value as Visit['priority'] })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="low">Baixa</option>
            <option value="medium">Média</option>
            <option value="high">Alta</option>
            <option value="urgent">Urgente</option>
          </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Responsável
            </label>
            <select
              value={formData.assignedTo}
              onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Não atribuído</option>
              {assignees.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Checklist */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Checklist
          </label>
          
          <div className="space-y-2 mb-3">
            {checklist.map((item) => (
              <div key={item.id} className="flex items-center gap-2 bg-gray-50 p-2 rounded">
                <input
                  type="checkbox"
                  checked={item.completed}
                  onChange={() => handleToggleChecklistItem(item.id)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <span className={`flex-1 text-sm ${item.completed ? 'line-through text-gray-500' : 'text-gray-700'}`}>
                  {item.text}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveChecklistItem(item.id)}
                  className="p-1 hover:bg-red-50 rounded transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-red-600" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newChecklistItem}
              onChange={(e) => setNewChecklistItem(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddChecklistItem())}
              placeholder="Adicionar item..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <Button
              type="button"
              onClick={handleAddChecklistItem}
              variant="secondary"
              className="flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              Adicionar
            </Button>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <FileText className="w-4 h-4 inline mr-1" />
            Observações
          </label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Informações adicionais, materiais necessários, etc..."
          />
        </div>

        {/* Attachments */}
        {visit && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Paperclip className="w-4 h-4 inline mr-1" />
              Anexos
            </label>
            <VisitAttachments
              visitId={visit.id}
              attachments={visit.attachments || []}
              onUpload={(files) => uploadVisitAttachments(visit.id, files)}
              onDelete={(attachmentId) => deleteVisitAttachment(visit.id, attachmentId)}
              readOnly={false}
            />
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">
            {visit ? 'Salvar Alterações' : 'Criar Visita'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
