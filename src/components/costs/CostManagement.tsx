import React, { useMemo, useState } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Calculator, FileText } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { PageHeader } from '../layout/PageHeader';
import { useData } from '../../contexts/DataContext';
import { Modal } from '../common/Modal';
import { ExportDialog } from '../common/ExportDialog';
import { formatCurrency, toNumber } from '../../utils/formatters';
import { ContractManagementPanel } from './ContractManagementPanel';
import { ContractBillingPanel } from './ContractBillingPanel';
import { ContractCollectionPanel } from './ContractCollectionPanel';
import { RevenueForecastPanel } from './RevenueForecastPanel';
import { ContractProfitabilityPanel } from './ContractProfitabilityPanel';
import { FinancialApprovalsPanel } from './FinancialApprovalsPanel';

export const CostManagement: React.FC = () => {
  const { showInfo, showSuccess } = useToast();
  const { projects } = useData();
  const [showAllocationModal, setShowAllocationModal] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [newAllocation, setNewAllocation] = useState({
    name: '',
    allocated: '',
    spent: '',
    color: 'bg-blue-500'
  });
  const totalBudget = projects.reduce((sum, project) => sum + toNumber(project.budget), 0);
  const totalSpent = projects.reduce((sum, project) => sum + toNumber(project.spent), 0);
  const remaining = totalBudget - totalSpent;
  const utilizationRate = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  const [costCategories, setCostCategories] = useState([
    { name: 'Recursos Humanos', allocated: 400000, spent: 320000, color: 'bg-blue-500' },
    { name: 'Software/Licenças', allocated: 180000, spent: 165000, color: 'bg-green-500' },
    { name: 'Hardware', allocated: 150000, spent: 95000, color: 'bg-purple-500' },
    { name: 'Treinamento', allocated: 80000, spent: 40000, color: 'bg-orange-500' },
    { name: 'Consultoria', allocated: 120000, spent: 85000, color: 'bg-red-500' },
    { name: 'Outros', allocated: 70000, spent: 15000, color: 'bg-gray-500' }
  ]);

  const reportData = useMemo(
    () => [
      ...costCategories.map((category) => ({
        tipo: 'Categoria',
        nome: category.name,
        orcamento: category.allocated,
        gasto: category.spent,
        saldo: category.allocated - category.spent,
        utilizacaoPercentual: Number(((category.spent / category.allocated) * 100).toFixed(2))
      })),
      ...projects.map((project) => ({
        tipo: 'Projeto',
        nome: project.name,
        orcamento: project.budget,
        gasto: project.spent,
        saldo: project.budget - project.spent,
        utilizacaoPercentual: Number(((project.spent / project.budget) * 100).toFixed(2))
      }))
    ],
    [costCategories, projects]
  );

  const handleNewAllocation = () => {
    setShowAllocationModal(true);
  };

  const handleGenerateReport = () => {
    setShowReportDialog(true);
  };

  const handleSaveAllocation = () => {
    const allocated = Number(newAllocation.allocated);
    const spent = Number(newAllocation.spent);

    if (!newAllocation.name.trim() || Number.isNaN(allocated) || Number.isNaN(spent)) {
      showInfo('Dados inválidos', 'Preencha nome, orçamento e gasto com valores válidos.');
      return;
    }

    setCostCategories((prev) => [
      ...prev,
      {
        name: newAllocation.name.trim(),
        allocated,
        spent,
        color: newAllocation.color
      }
    ]);
    setNewAllocation({ name: '', allocated: '', spent: '', color: 'bg-blue-500' });
    setShowAllocationModal(false);
    showSuccess('Alocação criada', 'Nova alocação de custos adicionada com sucesso.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestão de Custos"
        description="Monitore orçamentos e controle gastos dos projetos"
        breadcrumbs={[
          { label: 'Dashboard', onClick: () => {} },
          { label: 'Custos' }
        ]}
        actions={
          <div className="flex space-x-2">
            <button 
              onClick={handleNewAllocation}
              className="bg-accent text-white px-4 py-2 rounded-lg hover:bg-accent-dark transition-colors flex items-center space-x-2"
            >
              <Calculator size={20} />
              <span>Nova Alocação</span>
            </button>
            <button 
              onClick={handleGenerateReport}
              className="bg-success text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
            >
              <FileText size={20} />
              <span>Relatório</span>
            </button>
          </div>
        }
      />

      <RevenueForecastPanel />
      <ContractProfitabilityPanel />
      <FinancialApprovalsPanel />
      <ContractManagementPanel />
      <ContractBillingPanel />
      <ContractCollectionPanel />

      {/* Budget Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2 bg-blue-100 rounded-lg">
              <DollarSign className="h-6 w-6 text-info" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-600">Orçamento Total</h3>
              <p className="text-2xl font-bold text-primary">{formatCurrency(totalBudget)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2 bg-orange-100 rounded-lg">
              <TrendingUp className="h-6 w-6 text-warning" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-600">Valor Gasto</h3>
              <p className="text-2xl font-bold text-primary">{formatCurrency(totalSpent)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2 bg-green-100 rounded-lg">
              <TrendingDown className="h-6 w-6 text-success" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-600">Saldo Restante</h3>
              <p className="text-2xl font-bold text-primary">{formatCurrency(remaining)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Calculator className="h-6 w-6 text-violet" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-600">Taxa de Utilização</h3>
              <p className="text-2xl font-bold text-primary">{utilizationRate.toFixed(1)}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Budget Utilization Chart */}
      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <h3 className="text-lg font-semibold text-primary mb-4">Utilização do Orçamento</h3>
        <div className="mb-4">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Progresso Orçamentário</span>
            <span>{utilizationRate.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4">
            <div
              className={`h-4 rounded-full transition-all duration-300 ${
                utilizationRate > 90 ? 'bg-danger' : utilizationRate > 75 ? 'bg-warning' : 'bg-success'
              }`}
              style={{ width: `${Math.min(utilizationRate, 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>{formatCurrency(0)}</span>
            <span>{formatCurrency(totalBudget)}</span>
          </div>
        </div>
      </div>

      {/* Cost Categories */}
      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <h3 className="text-lg font-semibold text-primary mb-6">Alocação por Categoria</h3>
        <div className="space-y-4">
          {costCategories.map((category) => {
            const utilizationPercent = (category.spent / category.allocated) * 100;
            const remaining = category.allocated - category.spent;
            
            return (
              <div key={category.name} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className={`w-4 h-4 rounded-full ${category.color}`} />
                    <h4 className="font-medium text-primary">{category.name}</h4>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-primary">
                      {formatCurrency(category.spent)} / {formatCurrency(category.allocated)}
                    </div>
                    <div className="text-xs text-gray-500">{utilizationPercent.toFixed(1)}% utilizado</div>
                  </div>
                </div>

                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${category.color}`}
                    style={{ width: `${Math.min(utilizationPercent, 100)}%` }}
                  />
                </div>

                <div className="flex justify-between mt-2 text-xs text-gray-600">
                  <span>Restante: {formatCurrency(remaining)}</span>
                  <span className={utilizationPercent > 90 ? 'text-danger font-medium' : ''}>
                    {utilizationPercent > 100 ? 'Orçamento excedido!' : `${(100 - utilizationPercent).toFixed(1)}% disponível`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Project Costs */}
      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <h3 className="text-lg font-semibold text-primary mb-4">Custos por Projeto</h3>
        <div className="space-y-4">
          {projects.map((project) => {
            const utilizationPercent = (project.spent / project.budget) * 100;
            
            return (
              <div key={project.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="font-medium text-primary">{project.name}</h4>
                    <p className="text-sm text-gray-600">{project.description}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-primary">
                      {formatCurrency(project.spent)} / {formatCurrency(project.budget)}
                    </div>
                    <div className="text-xs text-gray-500">{utilizationPercent.toFixed(1)}% utilizado</div>
                  </div>
                </div>

                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${
                      utilizationPercent > 90 ? 'bg-danger' : utilizationPercent > 75 ? 'bg-warning' : 'bg-accent'
                    }`}
                    style={{ width: `${Math.min(utilizationPercent, 100)}%` }}
                  />
                </div>

                <div className="flex justify-between mt-2 text-xs text-gray-600">
                  <span>Status: {project.status === 'in_progress' ? 'Em Andamento' : 'Em Revisão'}</span>
                  <span>Progresso: {project.progress}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Modal
        isOpen={showAllocationModal}
        onClose={() => setShowAllocationModal(false)}
        title="Nova Alocação de Custos"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nome da Categoria</label>
            <input
              type="text"
              value={newAllocation.name}
              onChange={(e) => setNewAllocation((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
              placeholder="Ex: Infraestrutura"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Orçamento (R$)</label>
              <input
                type="number"
                min="0"
                value={newAllocation.allocated}
                onChange={(e) => setNewAllocation((prev) => ({ ...prev, allocated: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Gasto (R$)</label>
              <input
                type="number"
                min="0"
                value={newAllocation.spent}
                onChange={(e) => setNewAllocation((prev) => ({ ...prev, spent: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cor</label>
            <select
              value={newAllocation.color}
              onChange={(e) => setNewAllocation((prev) => ({ ...prev, color: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
            >
              <option value="bg-blue-500">Azul</option>
              <option value="bg-green-500">Verde</option>
              <option value="bg-purple-500">Roxo</option>
              <option value="bg-orange-500">Laranja</option>
              <option value="bg-red-500">Vermelho</option>
              <option value="bg-gray-500">Cinza</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setShowAllocationModal(false)}
              className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleSaveAllocation}
              className="px-4 py-2 rounded-lg bg-accent text-white hover:bg-accent-dark"
            >
              Salvar
            </button>
          </div>
        </div>
      </Modal>

      <ExportDialog
        isOpen={showReportDialog}
        onClose={() => setShowReportDialog(false)}
        title="Relatório de Custos"
        data={reportData}
        filename={`relatorio-custos-${new Date().toISOString().split('T')[0]}`}
      />
    </div>
  );
};
