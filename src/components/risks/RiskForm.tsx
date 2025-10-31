import React, { useState } from 'react';
import { X, AlertTriangle, Target, User, Building2 } from 'lucide-react';
import { Risk, User as UserType } from '../../types';
import { useData } from '../../contexts/DataContext';

interface RiskFormProps {
  risk?: Risk;
  onSave: (risk: Partial<Risk>) => void;
  onCancel: () => void;
}

export const RiskForm: React.FC<RiskFormProps> = ({ risk, onSave, onCancel }) => {
  const { users, projects, companies } = useData();
  
  const [formData, setFormData] = useState({
    title: risk?.title || '',
    description: risk?.description || '',
    level: risk?.level || 'medium' as Risk['level'],
    status: risk?.status || 'identified' as Risk['status'],
    probability: risk?.probability || 50,
    impact: risk?.impact || 50,
    mitigation: risk?.mitigation || '',
    ownerId: risk?.owner?.id || '',
    projectId: risk?.projectId || '',
    companyId: risk?.companyId || ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validação
    const newErrors: Record<string, string> = {};
    
    if (!formData.title.trim()) newErrors.title = 'Título é obrigatório';
    if (!formData.description.trim()) newErrors.description = 'Descrição é obrigatória';
    if (!formData.ownerId) newErrors.ownerId = 'Responsável é obrigatório';
    if (!formData.projectId) newErrors.projectId = 'Projeto é obrigatório';
    if (!formData.companyId) newErrors.companyId = 'Empresa é obrigatória';
    if (formData.probability < 0 || formData.probability > 100) newErrors.probability = 'Probabilidade deve estar entre 0 e 100';
    if (formData.impact < 0 || formData.impact > 100) newErrors.impact = 'Impacto deve estar entre 0 e 100';

    setErrors(newErrors);
    
    if (Object.keys(newErrors).length === 0) {
      const owner = users.find(u => u.id === formData.ownerId);
      
      onSave({
        ...formData,
        owner: owner!,
        riskScore: (formData.probability * formData.impact) / 100,
        actionPlan: risk?.actionPlan || []
      });
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const riskScore = (formData.probability * formData.impact) / 100;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn" onClick={onCancel}>
      <div 
        className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-gray-200/50 dark:border-gray-700/50 animate-scaleIn"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-primary dark:text-white">
            {risk ? 'Editar Risco' : 'Novo Risco'}
          </h2>
          <button
            onClick={onCancel}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Informações Básicas */}
          <div>
            <h3 className="text-lg font-semibold text-primary dark:text-white mb-4 flex items-center">
              <AlertTriangle size={20} className="mr-2" />
              Informações do Risco
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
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
                  Projeto *
                </label>
                <select
                  value={formData.projectId}
                  onChange={(e) => handleInputChange('projectId', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                    errors.projectId ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                  }`}
                >
                  <option value="">Selecione um projeto</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
                {errors.projectId && <p className="text-red-500 text-sm mt-1">{errors.projectId}</p>}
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
            </div>
          </div>

          {/* Análise de Risco */}
          <div>
            <h3 className="text-lg font-semibold text-primary dark:text-white mb-4 flex items-center">
              <Target size={20} className="mr-2" />
              Análise de Risco
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Nível
                </label>
                <select
                  value={formData.level}
                  onChange={(e) => handleInputChange('level', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="low">Baixo</option>
                  <option value="medium">Médio</option>
                  <option value="high">Alto</option>
                  <option value="critical">Crítico</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => handleInputChange('status', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="identified">Identificado</option>
                  <option value="analyzing">Analisando</option>
                  <option value="mitigating">Mitigando</option>
                  <option value="resolved">Resolvido</option>
                  <option value="accepted">Aceito</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Probabilidade (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.probability}
                  onChange={(e) => handleInputChange('probability', parseInt(e.target.value) || 0)}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                    errors.probability ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
                {errors.probability && <p className="text-red-500 text-sm mt-1">{errors.probability}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Impacto (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.impact}
                  onChange={(e) => handleInputChange('impact', parseInt(e.target.value) || 0)}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                    errors.impact ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
                {errors.impact && <p className="text-red-500 text-sm mt-1">{errors.impact}</p>}
              </div>
            </div>

            {/* Risk Score Display */}
            <div className="mt-4 p-4 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600 rounded-xl border border-gray-200 dark:border-gray-600">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Score de Risco:</span>
                <span className={`text-lg font-bold ${
                  riskScore >= 70 ? 'text-red-600' :
                  riskScore >= 50 ? 'text-orange-600' :
                  riskScore >= 30 ? 'text-yellow-600' : 'text-green-600'
                }`}>
                  {riskScore.toFixed(1)}
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2 mt-2">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${
                    riskScore >= 70 ? 'bg-red-500' :
                    riskScore >= 50 ? 'bg-orange-500' :
                    riskScore >= 30 ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                  style={{ width: `${riskScore}%` }}
                />
              </div>
            </div>
          </div>

          {/* Responsabilidade */}
          <div>
            <h3 className="text-lg font-semibold text-primary dark:text-white mb-4 flex items-center">
              <User size={20} className="mr-2" />
              Responsabilidade
            </h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Responsável *
              </label>
              <select
                value={formData.ownerId}
                onChange={(e) => handleInputChange('ownerId', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.ownerId ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              >
                <option value="">Selecione um responsável</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.name} - {user.email}
                  </option>
                ))}
              </select>
              {errors.ownerId && <p className="text-red-500 text-sm mt-1">{errors.ownerId}</p>}
            </div>
          </div>

          {/* Plano de Mitigação */}
          <div>
            <h3 className="text-lg font-semibold text-primary dark:text-white mb-4">
              Plano de Mitigação
            </h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Estratégia de Mitigação
              </label>
              <textarea
                value={formData.mitigation}
                onChange={(e) => handleInputChange('mitigation', e.target.value)}
                rows={4}
                placeholder="Descreva as ações para mitigar este risco..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          {/* Botões */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-3 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-xl transition-all duration-300 font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white hover:from-red-600 hover:to-red-700 rounded-xl transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              {risk ? 'Atualizar' : 'Criar'} Risco
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};