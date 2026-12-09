import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, DollarSign, Folder, Layers3, Users } from 'lucide-react';
import { Project, ClientAccount, ImplementationMethodology, ImplementationTemplate } from '../../types';
import { useData } from '../../contexts/DataContext';
import { useTenantContext } from '../../hooks/useTenantContext';
import { api } from '../../services/api';

interface ProjectFormProps {
  project?: Project;
  onSave: (project: Partial<Project>) => void;
  onCancel: () => void;
  saving?: boolean;
  canEditFinancial?: boolean;
}

export const ProjectForm: React.FC<ProjectFormProps> = ({ project, onSave, onCancel, saving = false, canEditFinancial = true }) => {
  const { companies, users } = useData();
  const { organizationId } = useTenantContext();
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [methodologies, setMethodologies] = useState<ImplementationMethodology[]>([]);
  const [templates, setTemplates] = useState<ImplementationTemplate[]>([]);
  const [loadingPlatformData, setLoadingPlatformData] = useState(false);

  const [formData, setFormData] = useState({
    name: project?.name || '',
    description: project?.description || '',
    companyId: project?.companyId || '',
    organizationId: project?.organizationId || organizationId || '',
    // UI selects clients.id; projects.client_id stores the linked companies.id.
    clientId: '',
    systemName: project?.systemName || '',
    forecastDate: project?.forecastDate || project?.endDate || '',
    consultantResponsibleId: project?.consultantResponsibleId || '',
    methodologyId: project?.methodologyId || '',
    templateId: project?.templateId || '',
    status: project?.status || ('planning' as Project['status']),
    progress: project?.progress || 0,
    startDate: project?.startDate || '',
    endDate: project?.endDate || '',
    budget: project?.budget || 0,
    spent: project?.spent || 0,
    managerId: project?.managerId || project?.manager?.id || '',
    teamIds: project?.team?.map((teamMember) => teamMember.id) || ([] as string[]),
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!organizationId) {
      return;
    }

    const loadPlatformData = async () => {
      try {
        setLoadingPlatformData(true);
        const [clientData, methodologyData, templateData] = await Promise.all([
          api.platform.getClients(organizationId),
          api.platform.getMethodologies(organizationId),
          api.platform.getTemplates(organizationId),
        ]);

        setClients(clientData);
        setMethodologies(methodologyData);
        setTemplates(templateData);

        setFormData((current) => ({
          ...current,
          organizationId,
          clientId: current.clientId || clientData.find((client) => client.legacyCompanyId === (project?.clientId || current.companyId))?.id || '',
        }));
      } catch (error) {
        console.error('Error loading project platform data:', error);
      } finally {
        setLoadingPlatformData(false);
      }
    };

    void loadPlatformData();
  }, [organizationId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) newErrors.name = 'Nome é obrigatório';
    if (!formData.description.trim()) newErrors.description = 'Descrição é obrigatória';
    if (!formData.companyId) newErrors.companyId = 'Empresa é obrigatória';
    if (!formData.startDate) newErrors.startDate = 'Data de início é obrigatória';
    if (!formData.endDate) newErrors.endDate = 'Data de término é obrigatória';
    if (!formData.managerId) newErrors.managerId = 'Gerente é obrigatório';
    const selectedClient = clients.find((client) => client.id === formData.clientId);
    if (formData.clientId && !selectedClient?.legacyCompanyId) newErrors.clientId = 'Cliente sem vínculo com empresa legada. Corrija o vínculo antes de salvar.';
    if (canEditFinancial && formData.budget <= 0) newErrors.budget = 'Orçamento deve ser maior que zero';

    if (new Date(formData.startDate) >= new Date(formData.endDate)) {
      newErrors.endDate = 'Data de término deve ser posterior à data de início';
    }

    if (canEditFinancial && formData.spent > formData.budget) {
      newErrors.spent = 'Valor gasto não pode ser maior que o orçamento';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      const manager = users.find((user) => user.id === formData.managerId);
      const team = users.filter((user) => formData.teamIds.includes(user.id));

      onSave({
        name: formData.name,
        description: formData.description,
        companyId: formData.companyId,
        organizationId: formData.organizationId || organizationId || formData.companyId,
        clientId: selectedClient?.legacyCompanyId || undefined,
        systemName: formData.systemName || undefined,
        forecastDate: formData.forecastDate || formData.endDate,
        consultantResponsibleId: formData.consultantResponsibleId || undefined,
        methodologyId: formData.methodologyId || undefined,
        templateId: formData.templateId || undefined,
        status: formData.status,
        progress: formData.progress,
        startDate: formData.startDate,
        endDate: formData.endDate,
        ...(canEditFinancial ? { budget: formData.budget, spent: formData.spent } : {}),
        manager: manager!,
        managerId: formData.managerId,
        team,
        phases: project?.phases || [],
      });
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleTeamChange = (userId: string, checked: boolean) => {
    if (checked) {
      setFormData((prev) => ({
        ...prev,
        teamIds: prev.teamIds.includes(userId) ? prev.teamIds : [...prev.teamIds, userId],
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      teamIds: prev.teamIds.filter((id) => id !== userId),
    }));
  };

  const availableUsers = useMemo(() => {
    const activeUsers = users.filter((user) => user.isActive !== false);
    const scopedUsers = activeUsers.filter(
      (user) =>
        user.companyId === formData.companyId ||
        user.companyId === 'saas_company' ||
        user.organizationId === formData.organizationId
    );

    const base = scopedUsers.length > 0 ? scopedUsers : activeUsers;
    const selectedIds = new Set([formData.managerId, formData.consultantResponsibleId, ...formData.teamIds].filter(Boolean));
    const selectedUsers = activeUsers.filter((user) => selectedIds.has(user.id));

    return [...base, ...selectedUsers].filter(
      (user, index, arr) => arr.findIndex((candidate) => candidate.id === user.id) === index
    );
  }, [users, formData.companyId, formData.organizationId, formData.managerId, formData.consultantResponsibleId, formData.teamIds]);

  const managerOptions = useMemo(() => {
    const roleFiltered = availableUsers.filter(
      (user) => user.role === 'admin_saas' || user.role === 'project_manager'
    );
    return roleFiltered.length > 0 ? roleFiltered : availableUsers;
  }, [availableUsers]);

  const consultantOptions = useMemo(
    () =>
      availableUsers.filter((user) =>
        ['admin_saas', 'project_manager', 'consultant'].includes(user.role)
      ),
    [availableUsers]
  );

  const selectedMethodologyTemplates = useMemo(() => {
    if (!formData.methodologyId) {
      return templates;
    }

    const filtered = templates.filter((template) => template.methodologyId === formData.methodologyId);
    return filtered.length > 0 ? filtered : templates;
  }, [templates, formData.methodologyId]);

  return (
    <div className="p-2">
      <form onSubmit={handleSubmit} className="space-y-8">
        <div>
          <h3 className="mb-4 flex items-center text-lg font-semibold text-primary dark:text-white">
            <Folder size={20} className="mr-2" />
            Informações do Projeto
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Nome do Projeto *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:bg-gray-700 dark:text-white ${
                  errors.name ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.name && <p className="mt-1 text-sm text-red-500">{errors.name}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Empresa Legada *
              </label>
              <select
                value={formData.companyId}
                onChange={(e) => handleInputChange('companyId', e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:bg-gray-700 dark:text-white ${
                  errors.companyId ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              >
                <option value="">Selecione uma empresa</option>
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.fantasyName}
                  </option>
                ))}
              </select>
              {errors.companyId && <p className="mt-1 text-sm text-red-500">{errors.companyId}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Cliente SaaS
              </label>
              <select
                value={formData.clientId}
                onChange={(e) => handleInputChange('clientId', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                <option value="">{loadingPlatformData ? 'Carregando...' : 'Selecione um cliente'}</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.company}
                  </option>
                ))}
              </select>
              {errors.clientId && <p role="alert" className="mt-1 text-sm text-red-500">{errors.clientId}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Sistema Implantado
              </label>
              <input
                type="text"
                value={formData.systemName}
                onChange={(e) => handleInputChange('systemName', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                placeholder="ERP Comercial, CRM, WMS..."
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Descrição *
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                rows={3}
                className={`w-full rounded-lg border px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:bg-gray-700 dark:text-white ${
                  errors.description ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.description && <p className="mt-1 text-sm text-red-500">{errors.description}</p>}
            </div>
          </div>
        </div>

        <div>
          <h3 className="mb-4 flex items-center text-lg font-semibold text-primary dark:text-white">
            <Layers3 size={20} className="mr-2" />
            Template e Metodologia
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Metodologia</label>
              <select
                value={formData.methodologyId}
                onChange={(e) => handleInputChange('methodologyId', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                <option value="">{loadingPlatformData ? 'Carregando...' : 'Selecione uma metodologia'}</option>
                {methodologies.map((methodology) => (
                  <option key={methodology.id} value={methodology.id}>
                    {methodology.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Template</label>
              <select
                value={formData.templateId}
                onChange={(e) => handleInputChange('templateId', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                <option value="">{loadingPlatformData ? 'Carregando...' : 'Selecione um template'}</option>
                {selectedMethodologyTemplates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-500">Template só é aplicado a projeto sem fases, tarefas, checklists ou treinamentos; o projeto é salvo antes da geração.</p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Consultor Responsável
              </label>
              <select
                value={formData.consultantResponsibleId}
                onChange={(e) => handleInputChange('consultantResponsibleId', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                <option value="">Selecione um consultor</option>
                {consultantOptions.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} - {user.email}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <h3 className="mb-4 flex items-center text-lg font-semibold text-primary dark:text-white">
            <Calendar size={20} className="mr-2" />
            Cronograma
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Data de Início *
              </label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => handleInputChange('startDate', e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:bg-gray-700 dark:text-white ${
                  errors.startDate ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.startDate && <p className="mt-1 text-sm text-red-500">{errors.startDate}</p>}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Data de Término *
              </label>
              <input
                type="date"
                value={formData.endDate}
                onChange={(e) => handleInputChange('endDate', e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:bg-gray-700 dark:text-white ${
                  errors.endDate ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.endDate && <p className="mt-1 text-sm text-red-500">{errors.endDate}</p>}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Previsão de Go Live
              </label>
              <input
                type="date"
                value={formData.forecastDate}
                onChange={(e) => handleInputChange('forecastDate', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
              <select
                value={formData.status}
                onChange={(e) => handleInputChange('status', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                <option value="planning">Planejamento</option>
                <option value="in_progress">Em Andamento</option>
                <option value="review">Em Revisão</option>
                <option value="completed">Concluído</option>
                <option value="delayed">Atrasado</option>
                <option value="cancelled">Cancelado</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <h3 className="mb-4 flex items-center text-lg font-semibold text-primary dark:text-white">
            <DollarSign size={20} className="mr-2" />
            Orçamento
          </h3>
          {!canEditFinancial && <p className="mb-2 text-sm text-gray-500">Valores financeiros restritos; novos projetos iniciam com orçamento zero até revisão por gestor.</p>}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {canEditFinancial && <>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Orçamento Total *
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.budget}
                onChange={(e) => handleInputChange('budget', parseFloat(e.target.value) || 0)}
                className={`w-full rounded-lg border px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:bg-gray-700 dark:text-white ${
                  errors.budget ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.budget && <p className="mt-1 text-sm text-red-500">{errors.budget}</p>}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Valor Gasto</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.spent}
                onChange={(e) => handleInputChange('spent', parseFloat(e.target.value) || 0)}
                className={`w-full rounded-lg border px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:bg-gray-700 dark:text-white ${
                  errors.spent ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.spent && <p className="mt-1 text-sm text-red-500">{errors.spent}</p>}
            </div>
            </>}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Progresso (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={formData.progress}
                onChange={(e) => handleInputChange('progress', parseInt(e.target.value, 10) || 0)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="mb-4 flex items-center text-lg font-semibold text-primary dark:text-white">
            <Users size={20} className="mr-2" />
            Equipe do Projeto
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Gerente do Projeto *
              </label>
              <select
                value={formData.managerId}
                onChange={(e) => handleInputChange('managerId', e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:bg-gray-700 dark:text-white ${
                  errors.managerId ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              >
                <option value="">Selecione um gerente</option>
                {managerOptions.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} - {user.email}
                  </option>
                ))}
              </select>
              {errors.managerId && <p className="mt-1 text-sm text-red-500">{errors.managerId}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Membros da Equipe
              </label>
              <p className="mb-2 text-xs text-amber-700">A seleção de equipe ainda não é salva pelo cadastro de projeto.</p>
              <div className="max-h-36 overflow-y-auto rounded-lg border border-gray-300 bg-white p-2 dark:border-gray-600 dark:bg-gray-700">
                {availableUsers.length === 0 && (
                  <p className="text-sm text-gray-500 dark:text-gray-300">
                    Nenhum usuário disponível. Cadastre usuários para montar a equipe.
                  </p>
                )}
                {availableUsers.map((user) => (
                  <label key={user.id} className="flex items-center space-x-2 py-1">
                    <input
                      type="checkbox"
                      checked={formData.teamIds.includes(user.id)}
                      onChange={(e) => handleTeamChange(user.id, e.target.checked)}
                      className="rounded border-gray-300 text-accent focus:ring-accent"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {user.name} - {user.email}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end space-x-3 border-t border-gray-200 pt-6 dark:border-gray-700">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl bg-gray-100 px-6 py-3 font-semibold text-gray-700 transition-all duration-300 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="disabled:opacity-50 disabled:cursor-not-allowed rounded-xl bg-gradient-to-r from-accent to-accent-dark px-6 py-3 font-semibold text-white shadow-lg transition-all duration-300 hover:scale-105 hover:from-accent-dark hover:to-accent hover:shadow-xl"
          >
            {saving ? 'Salvando...' : `${project ? 'Atualizar' : 'Criar'} Projeto`}
          </button>
        </div>
      </form>
    </div>
  );
};
