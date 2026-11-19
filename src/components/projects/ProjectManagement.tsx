import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Folder, Calendar, DollarSign, Users, CreditCard as Edit, Trash2, Eye, Globe, Activity, Target, WandSparkles, Layers3 } from 'lucide-react';
import { ImplementationTemplate, Project } from '../../types';
import { ProjectForm } from './ProjectForm';
import { ProjectMembers } from './ProjectMembers';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { StatusBadge } from '../common/StatusBadge';
import { ProgressBar } from '../common/ProgressBar';
import { DataTable } from '../common/DataTable';
import { StatsCard } from '../dashboard/StatsCard';
import { Modal } from '../common/Modal';
import { PageHeader } from '../layout/PageHeader';
import { AdvancedFilters } from '../common/AdvancedFilters';
import { ExportDialog } from '../common/ExportDialog';
import { BulkActions } from '../common/BulkActions';
import { formatCurrency, toNumber } from '../../utils/formatters';
import { useTenantAccess } from '../../hooks/useTenantAccess';
import type { User } from '../../types';
import { api } from '../../services/api';
import { useTenantContext } from '../../hooks/useTenantContext';
import { ProjectExecutionWorkspaceView } from './ProjectExecutionWorkspace';
import { DevelopmentWorkspaceContainer } from './DevelopmentWorkspaceContainer';


interface ProjectManagementProps {
  userRole?: User['role'];
}

export const ProjectManagement: React.FC<ProjectManagementProps> = ({ userRole = 'trainee' }) => {
  const { projects, companies, addProject, updateProject, deleteProject, refreshData } = useData();
  const { showSuccess, showError, showInfo } = useToast();
  const { organizationId } = useTenantContext();
  const { role: tenantRole } = useTenantAccess();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [templates, setTemplates] = useState<ImplementationTemplate[]>([]);
  const [selectedBootstrapProject, setSelectedBootstrapProject] = useState<Project | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [membersProject, setMembersProject] = useState<Project | null>(null);
  const [selectedViewProject, setSelectedViewProject] = useState<Project | null>(null);

  useEffect(() => {
    if (!organizationId) return;

    const loadTemplates = async () => {
      try {
        const data = await api.platform.getTemplates(organizationId);
        setTemplates(data);
      } catch (error) {
        console.error('Error loading templates for project management:', error);
      }
    };

    void loadTemplates();
  }, [organizationId]);

  const getStatusLabel = (status: Project['status']) => {
    switch (status) {
      case 'completed':
        return 'Concluído';
      case 'in_progress':
        return 'Em Andamento';
      case 'review':
        return 'Em Revisão';
      case 'delayed':
        return 'Atrasado';
      case 'cancelled':
        return 'Cancelado';
      default:
        return 'Planejamento';
    }
  };

  const getCompanyName = (companyId: string) => {
    const company = companies.find(c => c.id === companyId);
    return company ? company.fantasyName : 'Empresa Desconhecida';
  };

  const totalBudget = projects.reduce((sum, project) => sum + toNumber(project.budget), 0);
  const activeProjects = projects.filter(p => p.status === 'in_progress').length;
  const completedProjects = projects.filter(p => p.status === 'completed').length;
  const canViewFinancial = userRole === 'admin_saas' || tenantRole === 'admin' || tenantRole === 'gestor';
  const templateOptions = useMemo(
    () => templates.map((template) => ({ value: template.id, label: `${template.name} (${template.category})` })),
    [templates]
  );

  const columns = [
    {
      key: 'name',
      label: 'Projeto',
      sortable: true,
      render: (value: string, row: Project) => (
        <div className="flex items-center">
          <div className="w-10 h-10 bg-gradient-to-br from-accent to-accent-dark rounded-lg flex items-center justify-center">
            <Folder size={20} className="text-white" />
          </div>
          <div className="ml-4">
            <div className="text-sm font-medium text-primary dark:text-white">{row.name}</div>
            <div className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs">{row.description}</div>
          </div>
        </div>
      )
    },
    {
      key: 'companyId',
      label: 'Empresa',
      sortable: true,
      render: (value: string) => (
        <span className="text-sm text-gray-900 dark:text-white">{getCompanyName(value)}</span>
      )
    },
    {
      key: 'systemName',
      label: 'Sistema',
      sortable: true,
      render: (value: unknown, row: Project) => (
        <div>
          <div className="text-sm font-medium text-gray-900 dark:text-white">
            {String(value || row.systemName || 'Nao informado')}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            Go Live: {row.forecastDate ? new Date(row.forecastDate).toLocaleDateString('pt-BR') : 'Nao definido'}
          </div>
        </div>
      )
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (value: Project['status']) => <StatusBadge status={getStatusLabel(value)} />
    },
    {
      key: 'progress',
      label: 'Progresso',
      sortable: true,
      render: (value: number) => (
        <div className="flex items-center space-x-2">
          <ProgressBar value={value} size="sm" showLabel={false} className="w-16" />
          <span className="text-sm text-gray-900 dark:text-white font-medium">{value}%</span>
        </div>
      )
    },
    ...(canViewFinancial ? [{
      key: 'budget',
      label: 'Orçamento',
      sortable: true,
      render: (value: number, row: Project) => (
        <div>
          <div className="text-sm font-medium text-gray-900 dark:text-white">
            {formatCurrency(row.spent)} / {formatCurrency(value)}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {toNumber(value) > 0 ? Math.round((toNumber(row.spent) / toNumber(value)) * 100) : 0}% utilizado
          </div>
        </div>
      )
    }] : []),
    {
      key: 'endDate',
      label: 'Prazo',
      sortable: true,
      render: (value: string) => (
        <span className="text-sm text-gray-900 dark:text-white">
          {new Date(value).toLocaleDateString('pt-BR')}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Ações',
      render: (value: any, row: Project) => (
        <div className="flex items-center space-x-2">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setSelectedViewProject(row);
            }}
            className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 p-1 rounded transition-colors"
            title="Visualizar"
          >
            <Eye size={16} />
          </button>
          {canViewFinancial && <button type="button" onClick={(e) => { e.stopPropagation(); setMembersProject(row); }}
            className="text-indigo-600 hover:text-indigo-900 p-1 rounded" title="Gerenciar participantes" aria-label={`Gerenciar participantes de ${row.name}`}><Users size={16} /></button>}
          <button 
            onClick={(e) => {
              e.stopPropagation();
              handleEditProject(row);
            }}
            className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200 p-1 rounded transition-colors"
            title="Editar"
          >
            <Edit size={16} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedBootstrapProject(row);
              setSelectedTemplateId(row.templateId || '');
            }}
            className="text-amber-600 hover:text-amber-900 dark:text-amber-400 dark:hover:text-amber-300 p-1 rounded transition-colors"
            title="Aplicar template"
          >
            <WandSparkles size={16} />
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setShowDeleteConfirm(row.id);
            }}
            className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 p-1 rounded transition-colors"
            title="Excluir"
          >
            <Trash2 size={16} />
          </button>
        </div>
      )
    }
  ];

  const handleSaveProject = async (projectData: Partial<Project>) => {
    let savedProject: Project | null = null;
    try {
      setLoading(true);
      const { templateId, ...projectWithoutTemplate } = projectData;
      const shouldApply = Boolean(templateId && (!editingProject || templateId !== editingProject.templateId));
      savedProject = editingProject
        ? await updateProject(editingProject.id, projectWithoutTemplate)
        : await addProject(projectWithoutTemplate as Omit<Project, 'id' | 'createdAt' | 'updatedAt'>);
      // Project persistence is a separate request; close the form immediately to avoid duplicate creation on bootstrap failure.
      setShowAddModal(false);
      setEditingProject(null);
      if (shouldApply && templateId) {
        try {
          const result = await api.platform.bootstrapProjectTemplate(savedProject.id, templateId);
          await refreshData();
          showSuccess('Projeto salvo', result.templateApplication.state === 'already_applied' ? 'O template já havia sido aplicado.' : 'Projeto salvo e estrutura gerada pelo template.');
        } catch (error) {
          await refreshData().catch(() => undefined);
          showError('Projeto salvo; template não confirmado', `${error instanceof Error ? error.message : 'Não foi possível aplicar o template.'} Confira o projeto antes de tentar novamente.`);
        }
      } else {
        showSuccess('Projeto salvo', 'O projeto foi salvo com sucesso.');
      }
    } catch (error) {
      console.error('Error saving project:', error);
      showError(savedProject ? 'Projeto salvo; atualização incompleta' : 'Erro ao salvar projeto', error instanceof Error ? error.message : 'Não foi possível salvar o projeto.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    try {
      setLoading(true);
      await deleteProject(id);
      setShowDeleteConfirm(null);
      showSuccess('Projeto excluído', 'O projeto foi excluído com sucesso!');
    } catch (error) {
      console.error('Error deleting project:', error);
      showError('Erro', 'Ocorreu um erro ao excluir o projeto. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setShowAddModal(true);
    showInfo('Edição', `Editando projeto: ${project.name}`);
  };

  const handleBootstrapTemplate = async () => {
    if (!selectedBootstrapProject || !selectedTemplateId) {
      showError('Template obrigatório', 'Selecione um template para gerar a estrutura do projeto.');
      return;
    }

    try {
      setLoading(true);
      const result = await api.platform.bootstrapProjectTemplate(selectedBootstrapProject.id, selectedTemplateId);
      await refreshData();
      showSuccess('Template aplicado', result.templateApplication.state === 'already_applied' ? 'Este template já havia sido aplicado; nenhum item duplicado foi criado.' : 'A estrutura operacional do projeto foi gerada com sucesso.');
      setSelectedBootstrapProject(null);
      setSelectedTemplateId('');
    } catch (error) {
      console.error('Error bootstrapping project:', error);
      showError('Falha ao aplicar template', error instanceof Error ? error.message : 'Não foi possível gerar a estrutura de implantação.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportProjects = () => {
    setShowExportDialog(true);
  };

  const handleBulkAction = (actionId: string, projectIds: string[]) => {
    switch (actionId) {
      case 'archive':
        showInfo('Arquivamento', `Arquivando ${projectIds.length} projetos...`);
        break;
      case 'delete':
        showInfo('Exclusão', `Excluindo ${projectIds.length} projetos...`);
        break;
      default:
        showInfo('Ação em Lote', `Executando ação ${actionId} em ${projectIds.length} projetos`);
    }
    setSelectedProjects([]);
  };

  const filterOptions = [
    {
      key: 'status',
      label: 'Status',
      type: 'select' as const,
      options: [
        { value: 'planning', label: 'Planejamento' },
        { value: 'in_progress', label: 'Em Andamento' },
        { value: 'review', label: 'Em Revisão' },
        { value: 'completed', label: 'Concluído' },
        { value: 'delayed', label: 'Atrasado' },
        { value: 'cancelled', label: 'Cancelado' }
      ]
    },
    {
      key: 'company',
      label: 'Empresa',
      type: 'select' as const,
      options: companies.map(c => ({ value: c.id, label: c.fantasyName }))
    },
    {
      key: 'startDate',
      label: 'Data de Início',
      type: 'date' as const
    },
    {
      key: 'endDate',
      label: 'Data de Término',
      type: 'date' as const
    }
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      <PageHeader
        title="Gestão de Projetos"
        description="Gerencie projetos de implantação com metodologia, templates e visão de Go Live"
        breadcrumbs={[
          { label: 'Dashboard', onClick: () => {} },
          { label: 'Projetos' }
        ]}
        actions={
          <button 
            onClick={() => setShowAddModal(true)}
            className="btn-primary text-white px-6 py-3 rounded-2xl transition-all duration-300 flex items-center space-x-2 transform hover:scale-105 shadow-xl"
          >
            <Plus size={22} />
            <span>Novo Projeto</span>
          </button>
        }
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 animate-slideInFromTop">
        <StatsCard
          title="Total de Projetos"
          value={projects.length}
          icon={Folder}
          color="blue"
        />
        <StatsCard
          title="Projetos Ativos"
          value={activeProjects}
          icon={Calendar}
          color="green"
        />
        {canViewFinancial && (
          <StatsCard
            title="Orçamento Total"
            value={formatCurrency(totalBudget)}
            icon={DollarSign}
            color="purple"
          />
        )}
        <StatsCard
          title="Concluídos"
          value={completedProjects}
          icon={Users}
          color="orange"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/30 dark:bg-amber-900/10">
          <div className="flex items-center gap-3">
            <Layers3 className="text-amber-600 dark:text-amber-300" size={20} />
            <div>
              <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">Templates SaaS</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{templates.length}</p>
            </div>
          </div>
        </div>
        <div className="rounded-3xl border border-blue-200 bg-blue-50 p-5 dark:border-blue-900/30 dark:bg-blue-900/10">
          <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">Projetos com template</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {projects.filter((project) => Boolean(project.templateId)).length}
          </p>
        </div>
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900/30 dark:bg-emerald-900/10">
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Go Live previsto</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {projects.filter((project) => Boolean(project.forecastDate)).length}
          </p>
        </div>
      </div>

      {/* Projects DataTable */}
      <div className="animate-slideInFromBottom">
        {showAdvancedFilters && (
          <AdvancedFilters
            filters={filterOptions}
            onFiltersChange={(filters) => showInfo('Filtros', 'Aplicando filtros avançados...')}
            onReset={() => showInfo('Filtros', 'Filtros resetados')}
            className="mb-6"
          />
        )}
        
        <DataTable
          data={projects}
          columns={columns}
          searchPlaceholder="Buscar projetos..."
          itemsPerPage={10}
          loading={loading}
          exportable={true}
          onExport={handleExportProjects}
          selectable={true}
          selectedItems={selectedProjects}
          onSelectionChange={setSelectedProjects}
          bulkActions={[
            { id: 'export', label: 'Exportar', icon: Globe, variant: 'secondary' },
            { id: 'archive', label: 'Arquivar', icon: Activity, variant: 'secondary' },
            { id: 'delete', label: 'Excluir', icon: Target, variant: 'danger' }
          ]}
          onBulkAction={handleBulkAction}
          onRowClick={(project) => setSelectedViewProject(project as Project)}
        />
      </div>

      {/* Export Dialog */}
      <ExportDialog
        isOpen={showExportDialog}
        onClose={() => setShowExportDialog(false)}
        title="Projetos"
        data={projects}
        filename="projetos"
      />

      <Modal isOpen={Boolean(membersProject)} onClose={() => setMembersProject(null)} title={`Participantes: ${membersProject?.name || ''}`} size="md">
        {membersProject && <ProjectMembers projectId={membersProject.id} />}
      </Modal>

      {/* Project Form Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingProject(null);
        }}
        title={editingProject ? 'Editar Projeto' : 'Novo Projeto'}
        size="xl"
      >
        <ProjectForm
          project={editingProject || undefined}
          onSave={handleSaveProject}
          saving={loading}
          canEditFinancial={canViewFinancial}
          onCancel={() => {
            setShowAddModal(false);
            setEditingProject(null);
          }}
        />
      </Modal>

      <Modal
        isOpen={!!selectedViewProject}
        onClose={() => setSelectedViewProject(null)}
        title={selectedViewProject ? `Workspace do Projeto: ${selectedViewProject.name}` : 'Workspace do Projeto'}
        size="xl"
      >
        {selectedViewProject && (
          <div className="space-y-6">
            {/* Workspace operacional (fases/checklist/tarefas/history) */}
            <ProjectExecutionWorkspaceView projectId={selectedViewProject.id} />

            {/* Módulo 3 (Desenvolvimento): MVP Backlog/Sprints/Dev Fires/Roadmap */}
            <div className="mt-6">
              <DevelopmentWorkspaceContainer projectId={selectedViewProject.id} />
            </div>

          </div>
        )}
      </Modal>



      <Modal
        isOpen={!!selectedBootstrapProject}
        onClose={() => {
          setSelectedBootstrapProject(null);
          setSelectedTemplateId('');
        }}
        title="Aplicar Template de Implantação"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Gere fases, tarefas e checklists a partir de um template para <strong>{selectedBootstrapProject?.name}</strong>.
            A primeira aplicação exige projeto sem estrutura operacional. Treinamentos não são gerados automaticamente; tarefas iniciam sem responsável e com prazo provisório de sete dias.
          </p>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Template</label>
            <select
              value={selectedTemplateId}
              onChange={(e) => setSelectedTemplateId(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-accent bg-white text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            >
              <option value="">Selecione um template</option>
              {templateOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedBootstrapProject(null);
                setSelectedTemplateId('');
              }}
              className="rounded-xl bg-gray-100 px-4 py-2 font-semibold text-gray-700 dark:bg-gray-700 dark:text-gray-300"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void handleBootstrapTemplate()}
              className="rounded-xl bg-gradient-to-r from-accent to-accent-dark px-4 py-2 font-semibold text-white"
            >
              Aplicar template
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={!!showDeleteConfirm}
        title="Confirmar Exclusão"
        message="Tem certeza que deseja excluir este projeto? Esta ação não pode ser desfeita."
        confirmText="Excluir"
        cancelText="Cancelar"
        type="danger"
        onConfirm={() => showDeleteConfirm && handleDeleteProject(showDeleteConfirm)}
        onCancel={() => setShowDeleteConfirm(null)}
      />
    </div>
  );
};
