import React, { useState } from 'react';
import { Plus, Folder, Calendar, DollarSign, Users, CreditCard as Edit, Trash2, Eye, Globe, Activity, Target } from 'lucide-react';
import { Project } from '../../types';
import { ProjectForm } from './ProjectForm';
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

export const ProjectManagement: React.FC = () => {
  const { projects, companies, addProject, updateProject, deleteProject } = useData();
  const { showSuccess, showError, showInfo } = useToast();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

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

  const totalBudget = projects.reduce((sum, project) => sum + project.budget, 0);
  const activeProjects = projects.filter(p => p.status === 'in_progress').length;
  const completedProjects = projects.filter(p => p.status === 'completed').length;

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
    {
      key: 'budget',
      label: 'Orçamento',
      sortable: true,
      render: (value: number, row: Project) => (
        <div>
          <div className="text-sm font-medium text-gray-900 dark:text-white">
            R$ {row.spent.toLocaleString('pt-BR')} / R$ {value.toLocaleString('pt-BR')}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {Math.round((row.spent / value) * 100)}% utilizado
          </div>
        </div>
      )
    },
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
              showInfo('Projeto', `Visualizando projeto: ${row.name}`);
            }}
            className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 p-1 rounded transition-colors"
            title="Visualizar"
          >
            <Eye size={16} />
          </button>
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
    try {
      setLoading(true);
      if (editingProject) {
        await updateProject(editingProject.id, projectData);
        showSuccess('Projeto atualizado', 'O projeto foi atualizado com sucesso!');
      } else {
        await addProject(projectData as Omit<Project, 'id' | 'createdAt' | 'updatedAt'>);
        showSuccess('Projeto criado', 'O novo projeto foi criado com sucesso!');
      }
      setShowAddModal(false);
      setEditingProject(null);
    } catch (error) {
      console.error('Error saving project:', error);
      showError('Erro', 'Ocorreu um erro ao salvar o projeto. Tente novamente.');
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
        description="Gerencie todos os projetos de implantação"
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
        <StatsCard
          title="Orçamento Total"
          value={`R$ ${totalBudget.toLocaleString('pt-BR')}`}
          icon={DollarSign}
          color="purple"
        />
        <StatsCard
          title="Concluídos"
          value={completedProjects}
          icon={Users}
          color="orange"
        />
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
          onRowClick={(project) => showInfo('Projeto', `Visualizando detalhes: ${project.name}`)}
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
          onCancel={() => {
            setShowAddModal(false);
            setEditingProject(null);
          }}
        />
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