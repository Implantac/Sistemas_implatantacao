import React, { useState } from 'react';
import { Plus, Search, Filter, Building2, Users, Calendar, DollarSign, MoreVertical, Edit, Trash2, Eye, FileText, Download } from 'lucide-react';
import { Company } from '../../types';
import { CompanyForm } from './CompanyForm';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { PageHeader } from '../layout/PageHeader';
import { EmptyState } from '../common/EmptyState';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { Modal } from '../common/Modal';
import { ExportDialog } from '../common/ExportDialog';

export const CompanyManagement: React.FC = () => {
  const { companies, addCompany, updateCompany, deleteCompany } = useData();
  const { showSuccess, showError, showInfo } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [loading, setLoading] = useState(false);

  const filteredCompanies = companies.filter(company => {
    const matchesSearch = company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         company.fantasyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         company.cnpj.includes(searchTerm);
    
    const matchesStatus = statusFilter === 'all' || company.contractData?.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'inactive':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'suspended':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'active':
        return 'Ativo';
      case 'inactive':
        return 'Inativo';
      case 'suspended':
        return 'Suspenso';
      default:
        return 'Desconhecido';
    }
  };

  const totalValue = companies.reduce((sum, company) => sum + (company.contractData?.value || 0), 0);
  const activeCompanies = companies.filter(c => c.contractData?.status === 'active').length;

  const handleSaveCompany = async (companyData: Partial<Company>) => {
    try {
      setLoading(true);
      if (editingCompany) {
        await updateCompany(editingCompany.id, companyData);
        showSuccess('Empresa atualizada', 'A empresa foi atualizada com sucesso!');
      } else {
        await addCompany(companyData as Omit<Company, 'id' | 'createdAt' | 'updatedAt'>);
        showSuccess('Empresa criada', 'A nova empresa foi criada com sucesso!');
      }
      setShowAddModal(false);
      setEditingCompany(null);
    } catch (error) {
      console.error('Error saving company:', error);
      showError('Erro', 'Ocorreu um erro ao salvar a empresa. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCompany = async (id: string) => {
    try {
      setLoading(true);
      await deleteCompany(id);
      setShowDeleteConfirm(null);
      showSuccess('Empresa excluída', 'A empresa foi excluída com sucesso!');
    } catch (error) {
      console.error('Error deleting company:', error);
      showError('Erro', 'Ocorreu um erro ao excluir a empresa. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditCompany = (company: Company) => {
    setEditingCompany(company);
    setShowAddModal(true);
    showInfo('Edição', `Editando empresa: ${company.fantasyName}`);
  };

  const handleExportCompanies = () => {
    setShowExportDialog(true);
  };

  const handleGenerateReport = () => {
    showInfo('Relatório', 'Gerando relatório de empresas...');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestão de Empresas"
        description="Gerencie todas as empresas clientes da plataforma"
        breadcrumbs={[
          { label: 'Dashboard', onClick: () => {} },
          { label: 'Empresas' }
        ]}
        actions={
          <div className="flex space-x-3">
            <button 
              onClick={handleExportCompanies}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <Download size={20} />
              <span>Exportar</span>
            </button>
            <button 
              onClick={handleGenerateReport}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
            >
              <FileText size={20} />
              <span>Relatório</span>
            </button>
            <button 
              onClick={() => setShowAddModal(true)}
              className="bg-accent text-white px-4 py-2 rounded-lg hover:bg-accent-dark transition-colors flex items-center space-x-2"
            >
              <Plus size={20} />
              <span>Nova Empresa</span>
            </button>
          </div>
        }
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <Building2 className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Total de Empresas</p>
              <p className="text-2xl font-bold text-primary dark:text-white">{companies.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
              <Users className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Empresas Ativas</p>
              <p className="text-2xl font-bold text-primary dark:text-white">{activeCompanies}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <DollarSign className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Valor Total Contratos</p>
              <p className="text-2xl font-bold text-primary dark:text-white">R$ {totalValue.toLocaleString('pt-BR')}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
              <Calendar className="h-6 w-6 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Contratos Vencendo</p>
              <p className="text-2xl font-bold text-primary dark:text-white">1</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Buscar por nome, CNPJ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <Filter size={16} className="text-gray-500" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="all">Todos os status</option>
              <option value="active">Ativo</option>
              <option value="inactive">Inativo</option>
              <option value="suspended">Suspenso</option>
            </select>
          </div>
        </div>
      </div>

      {/* Companies Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Empresa
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  CNPJ
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Valor Contrato
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Vigência
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredCompanies.map((company) => (
                <tr key={company.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-gradient-to-br from-accent to-accent-dark rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-sm">
                          {(company.fantasyName || 'EM').substring(0, 2).toUpperCase()}
                        </span>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-primary dark:text-white">{company.fantasyName}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{company.name}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {company.cnpj}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(company.contractData?.status || 'pending')}`}>
                      {getStatusLabel(company.contractData?.status || 'pending')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    R$ {(company.contractData?.value || 0).toLocaleString('pt-BR')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {company.contractData?.startDate ? new Date(company.contractData.startDate).toLocaleDateString('pt-BR') : 'N/A'} - {' '}
                    {company.contractData?.endDate ? new Date(company.contractData.endDate).toLocaleDateString('pt-BR') : 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => showInfo('Empresa', `Visualizando dados de ${company.fantasyName}`)}
                        className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 p-1 rounded"
                        title="Visualizar"
                      >
                        <Eye size={16} />
                      </button>
                      <button 
                        onClick={() => handleEditCompany(company)}
                        className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200 p-1 rounded"
                        title="Editar"
                      >
                        <Edit size={16} />
                      </button>
                      <button 
                        onClick={() => setShowDeleteConfirm(company.id)}
                        className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 p-1 rounded"
                        title="Excluir"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filteredCompanies.length === 0 && (
        <EmptyState
          icon={Building2}
          title="Nenhuma empresa encontrada"
          description="Tente ajustar os filtros ou adicione uma nova empresa"
          action={{
            label: 'Nova Empresa',
            onClick: () => setShowAddModal(true)
          }}
        />
      )}

      {/* Company Form Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingCompany(null);
        }}
        title={editingCompany ? 'Editar Empresa' : 'Nova Empresa'}
        size="xl"
      >
        <CompanyForm
          company={editingCompany || undefined}
          onSave={handleSaveCompany}
          onCancel={() => {
            setShowAddModal(false);
            setEditingCompany(null);
          }}
        />
      </Modal>

      {/* Export Dialog */}
      <ExportDialog
        isOpen={showExportDialog}
        onClose={() => setShowExportDialog(false)}
        title="Empresas"
        data={companies}
        filename="empresas"
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={!!showDeleteConfirm}
        title="Confirmar Exclusão"
        message="Tem certeza que deseja excluir esta empresa? Esta ação não pode ser desfeita."
        confirmText="Excluir"
        cancelText="Cancelar"
        type="danger"
        onConfirm={() => showDeleteConfirm && handleDeleteCompany(showDeleteConfirm)}
        onCancel={() => setShowDeleteConfirm(null)}
      />
    </div>
  );
};