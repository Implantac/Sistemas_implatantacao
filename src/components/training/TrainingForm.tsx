import React, { useState } from 'react';
import { GraduationCap, BookOpen } from 'lucide-react';
import { TrainingModule } from '../../types';
import { useData } from '../../contexts/DataContext';

interface TrainingFormProps {
  module?: TrainingModule;
  onSave: (module: Partial<TrainingModule>) => void;
  onCancel: () => void;
  saving?: boolean;
}

export const TrainingForm: React.FC<TrainingFormProps> = ({ module, onSave, onCancel, saving = false }) => {
  const { companies, projects, users } = useData();

  const MODULE_OPTIONS = [
    { value: 'Comercial', label: 'Comercial' },
    { value: 'Estoque', label: 'Estoque' },
    { value: 'Faturamento', label: 'Faturamento' },
    { value: 'Industrial', label: 'Industrial' },
    { value: 'Producao', label: 'Produção' },
    { value: 'GRH', label: 'GRH' },
    { value: 'Imobilizado', label: 'Imobilizado' },
    { value: 'Pagar', label: 'Pagar' },
    { value: 'Receber', label: 'Receber' },
    { value: 'Tesouraria', label: 'Tesouraria' },
    { value: 'Integra_Fiscal', label: 'Integra Fiscal' },
    { value: 'MDFe', label: 'MDF-e' },
    { value: 'CTe', label: 'CT-e' }
  ];
  
  const [formData, setFormData] = useState({
    title: module?.title || '',
    module: module?.module || '' as TrainingModule['module'],
    description: module?.description || '',
    type: module?.type || 'video' as TrainingModule['type'],
    content: module?.content || '',
    duration: module?.duration || 0,
    companyId: module?.companyId || '',
    projectId: module?.projectId || '',
    isRequired: module?.isRequired ?? true,
    order: module?.order || 1,
    responsibleUserId: module?.responsibleUserId || '',
    participants: module?.participants || [],
    startDate: module?.startDate || '',
    startTime: module?.startTime || '',
    createTask: module?.createTask ?? false,
    createCalendarEvent: module?.createCalendarEvent ?? false,
    createVisit: module?.createVisit ?? false
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    
    // Validação
    const newErrors: Record<string, string> = {};
    
    if (!formData.module) newErrors.module = 'Módulo é obrigatório';
    if (!formData.title.trim()) newErrors.title = 'Título é obrigatório';
    if (!formData.description.trim()) newErrors.description = 'Descrição é obrigatória';
    if (!formData.content.trim()) newErrors.content = 'Conteúdo é obrigatório';
    if (!formData.companyId) newErrors.companyId = 'Empresa é obrigatória';
    if (formData.duration <= 0) newErrors.duration = 'Duração deve ser maior que zero';
    if (formData.order <= 0) newErrors.order = 'Ordem deve ser maior que zero';

    setErrors(newErrors);
    
    if (Object.keys(newErrors).length === 0) {
      onSave(formData);
    }
  };

  const handleInputChange = (field: string, value: string | number | boolean | string[]) => {
    setFormData(prev => field === 'companyId' ? { ...prev, companyId: String(value), projectId: '', responsibleUserId: '', participants: [] } : { ...prev, [field]: value });
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleParticipantsChange = (userId: string, checked: boolean) => {
    const currentParticipants = formData.participants || [];
    if (checked) {
      setFormData(prev => ({ ...prev, participants: [...currentParticipants, userId] }));
    } else {
      setFormData(prev => ({ ...prev, participants: currentParticipants.filter(id => id !== userId) }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Informações Básicas */}
      <div>
        <h3 className="text-lg font-semibold text-primary dark:text-white mb-4 flex items-center">
          <GraduationCap size={20} className="mr-2" />
          Informações do Módulo
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Módulo *
            </label>
            <select
              value={formData.module}
              onChange={(e) => handleInputChange('module', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                errors.module ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              }`}
            >
              <option value="">Selecione um módulo</option>
              {MODULE_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {errors.module && <p className="text-red-500 text-sm mt-1">{errors.module}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Título *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => handleInputChange('title', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                errors.title ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              }`}
            />
            {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title}</p>}
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Descrição *
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              rows={3}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                errors.description ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              }`}
            />
            {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Tipo *
            </label>
            <select
              value={formData.type}
              onChange={(e) => handleInputChange('type', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="video">Vídeo</option>
              <option value="document">Documento</option>
              <option value="quiz">Quiz</option>
              <option value="interactive">Interativo</option>
              <option value="presencial">Presencial</option>
              <option value="remoto">Remoto</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Duração (minutos) *
            </label>
            <input
              type="number"
              min="1"
              value={formData.duration}
              onChange={(e) => handleInputChange('duration', parseInt(e.target.value) || 0)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                errors.duration ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              }`}
            />
            {errors.duration && <p className="text-red-500 text-sm mt-1">{errors.duration}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Empresa *
            </label>
            <select
              value={formData.companyId}
              onChange={(e) => handleInputChange('companyId', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                errors.companyId ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              }`}
            >
              <option value="">Selecione uma empresa</option>
              {companies.map(company => (
                <option key={company.id} value={company.id}>
                  {company.fantasyName}
                </option>
              ))}
            </select>
            {errors.companyId && <p className="text-red-500 text-sm mt-1">{errors.companyId}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Projeto (Opcional)
            </label>
            <select
              value={formData.projectId}
              onChange={(e) => handleInputChange('projectId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="">Selecione um projeto (opcional)</option>
              {projects.filter(p => p.companyId === formData.companyId).map(project => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Responsável (Opcional)
            </label>
            <select
              value={formData.responsibleUserId}
              onChange={(e) => handleInputChange('responsibleUserId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="">Selecione um responsável</option>
              {users.filter(u => u.companyId === formData.companyId || u.companyId === 'saas_company').map(user => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Participantes (Opcional)
            </label>
            <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-3 bg-white dark:bg-gray-700 max-h-40 overflow-y-auto">
              {users.filter(u => u.companyId === formData.companyId || u.companyId === 'saas_company').map(user => (
                <label key={user.id} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-600 p-1 rounded">
                  <input
                    type="checkbox"
                    checked={formData.participants?.includes(user.id) || false}
                    onChange={(e) => handleParticipantsChange(user.id, e.target.checked)}
                    className="rounded border-gray-300 text-accent focus:ring-accent"
                  />
                  <span className="text-gray-900 dark:text-gray-200 text-sm">{user.name}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Conteúdo */}
      <div>
        <h3 className="text-lg font-semibold text-primary dark:text-white mb-4 flex items-center">
          <BookOpen size={20} className="mr-2" />
          Conteúdo do Treinamento
        </h3>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Conteúdo *
          </label>
          <textarea
            value={formData.content}
            onChange={(e) => handleInputChange('content', e.target.value)}
            rows={6}
            placeholder="Descreva o conteúdo do treinamento, links para vídeos, documentos, etc."
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
              errors.content ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
            }`}
          />
          {errors.content && <p className="text-red-500 text-sm mt-1">{errors.content}</p>}
        </div>
      </div>

      {/* Configurações */}
      <div>
        <h3 className="text-lg font-semibold text-primary dark:text-white mb-4">
          Configurações
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Ordem de Exibição *
            </label>
            <input
              type="number"
              min="1"
              value={formData.order}
              onChange={(e) => handleInputChange('order', parseInt(e.target.value) || 1)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                errors.order ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              }`}
            />
            {errors.order && <p className="text-red-500 text-sm mt-1">{errors.order}</p>}
          </div>

          <div className="flex items-center space-x-3 pt-6">
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isRequired}
                onChange={(e) => handleInputChange('isRequired', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-accent-light rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent"></div>
            </label>
            <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">
              Treinamento Obrigatório
            </span>
          </div>
        </div>
      </div>

      {/* Agendamento */}
      <div>
        <h3 className="text-lg font-semibold text-primary dark:text-white mb-4">
          Agendamento (Opcional)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Data de Início
            </label>
            <input
              type="date"
              value={formData.startDate}
              onChange={(e) => handleInputChange('startDate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Horário de Início
            </label>
            <input
              type="time"
              value={formData.startTime}
              onChange={(e) => handleInputChange('startTime', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          {!module && <div className="flex items-center space-x-3 pt-4">
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.createTask}
                onChange={(e) => handleInputChange('createTask', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-accent-light rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent"></div>
            </label>
            <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">
              Criar tarefa automaticamente
            </span>
          </div>}

          <p className="text-sm text-gray-600 dark:text-gray-300">Para compartilhar o agendamento com a equipe, cadastre-o na seção Agenda.</p>

          {!module && <div className="flex items-center space-x-3 pt-4">
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.createVisit}
                onChange={(e) => handleInputChange('createVisit', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-accent-light rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent"></div>
            </label>
            <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">
              Criar agendamento de visita
            </span>
          </div>}
        </div>
      </div>

      {/* Botões */}
      <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-6 py-3 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-xl transition-all duration-300 font-semibold"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700 rounded-xl transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
        >
          {saving ? 'Salvando...' : `${module ? 'Atualizar' : 'Criar'} Módulo`}
        </button>
      </div>
    </form>
  );
};

