import React from 'react';
import { DollarSign, TrendingUp, TrendingDown, Calculator, FileText } from 'lucide-react';
import { projects } from '../../data/mockData';
import { useToast } from '../../contexts/ToastContext';
import { PageHeader } from '../layout/PageHeader';

export const CostManagement: React.FC = () => {
  const { showInfo } = useToast();
  const totalBudget = projects.reduce((sum, project) => sum + project.budget, 0);
  const totalSpent = projects.reduce((sum, project) => sum + project.spent, 0);
  const remaining = totalBudget - totalSpent;
  const utilizationRate = (totalSpent / totalBudget) * 100;

  const costCategories = [
    { name: 'Recursos Humanos', allocated: 400000, spent: 320000, color: 'bg-blue-500' },
    { name: 'Software/Licenças', allocated: 180000, spent: 165000, color: 'bg-green-500' },
    { name: 'Hardware', allocated: 150000, spent: 95000, color: 'bg-purple-500' },
    { name: 'Treinamento', allocated: 80000, spent: 40000, color: 'bg-orange-500' },
    { name: 'Consultoria', allocated: 120000, spent: 85000, color: 'bg-red-500' },
    { name: 'Outros', allocated: 70000, spent: 15000, color: 'bg-gray-500' }
  ];

  const handleNewAllocation = () => {
    showInfo('Nova Alocação', 'Abrindo formulário para nova alocação de custos...');
  };

  const handleGenerateReport = () => {
    showInfo('Relatório', 'Gerando relatório de custos...');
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

      {/* Budget Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2 bg-blue-100 rounded-lg">
              <DollarSign className="h-6 w-6 text-info" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-600">Orçamento Total</h3>
              <p className="text-2xl font-bold text-primary">R$ {totalBudget.toLocaleString('pt-BR')}</p>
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
              <p className="text-2xl font-bold text-primary">R$ {totalSpent.toLocaleString('pt-BR')}</p>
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
              <p className="text-2xl font-bold text-primary">R$ {remaining.toLocaleString('pt-BR')}</p>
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
            <span>R$ 0</span>
            <span>R$ {totalBudget.toLocaleString('pt-BR')}</span>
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
                      R$ {category.spent.toLocaleString('pt-BR')} / R$ {category.allocated.toLocaleString('pt-BR')}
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
                  <span>Restante: R$ {remaining.toLocaleString('pt-BR')}</span>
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
                      R$ {project.spent.toLocaleString('pt-BR')} / R$ {project.budget.toLocaleString('pt-BR')}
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
    </div>
  );
};