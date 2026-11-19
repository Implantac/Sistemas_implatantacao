import React, { useState } from 'react';
import { Plus, Filter, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';
import { RiskCard } from './RiskCard';
import { RiskForm } from './RiskForm';
import { Risk } from '../../types';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';
import { PageHeader } from '../layout/PageHeader';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';
import { QualityGovernancePanel } from './QualityGovernancePanel';

export const RiskManagement: React.FC = () => {
  const { showSuccess, showInfo, showError } = useToast();
  const { risks: dataRisks, addRisk, updateRisk, deleteRisk, users } = useData();
  const [filteredRisks, setFilteredRisks] = useState<Risk[]>([]);
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRisk, setEditingRisk] = useState<Risk | null>(null);

  const handleFilter = () => {
    let filtered = dataRisks;

    if (filterLevel !== 'all') {
      filtered = filtered.filter(risk => risk.level === filterLevel);
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter(risk => risk.status === filterStatus);
    }

    setFilteredRisks(filtered);
  };

  React.useEffect(() => {
    handleFilter();
  }, [filterLevel, filterStatus, dataRisks]);

  const riskStats = {
    total: dataRisks.length,
    critical: dataRisks.filter(r => r.level === 'critical').length,
    high: dataRisks.filter(r => r.level === 'high').length,
    resolved: dataRisks.filter(r => r.status === 'resolved').length,
    mitigating: dataRisks.filter(r => r.status === 'mitigating').length
  };

  const handleNewRisk = () => {
    setShowAddModal(true);
  };

  const handleSaveRisk = async (riskData: Partial<Risk>) => {
    try {
      if (editingRisk) {
        await updateRisk(editingRisk.id, riskData);
        showSuccess('Risco atualizado', 'O risco foi atualizado com sucesso!');
      } else {
        await addRisk(riskData as Omit<Risk, 'id' | 'createdAt' | 'updatedAt'>);
        showSuccess('Risco criado', 'O novo risco foi criado com sucesso!');
      }
      setShowAddModal(false);
      setEditingRisk(null);
    } catch (error) {
      console.error('Error saving risk:', error);
      showError('Erro', 'Ocorreu um erro ao salvar o risco. Tente novamente.');
    }
  };

  const handleEditRisk = (risk: Risk) => {
    setEditingRisk(risk);
    setShowAddModal(true);
  };

  const handleDeleteRisk = async (riskId: string) => {
    try {
      await deleteRisk(riskId);
      showSuccess('Risco excluído', 'O risco foi excluído com sucesso!');
    } catch (error) {
      console.error('Error deleting risk:', error);
      showError('Erro', 'Ocorreu um erro ao excluir o risco. Tente novamente.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Controle de Riscos"
        description="Identifique, monitore e mitigue riscos dos projetos"
        breadcrumbs={[
          { label: 'Dashboard', onClick: () => {} },
          { label: 'Riscos' }
        ]}
        actions={
          <button 
            onClick={handleNewRisk}
            className="bg-danger text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors flex items-center space-x-2"
          >
            <Plus size={20} />
            <span>Novo Risco</span>
          </button>
        }
      />

      <QualityGovernancePanel users={users} />

      {/* Risk Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-lg border border-gray-200 text-center">
          <div className="text-2xl font-bold text-primary">{riskStats.total}</div>
          <div className="text-sm text-gray-600">Total</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-red-200 text-center bg-red-50">
          <div className="text-2xl font-bold text-danger">{riskStats.critical}</div>
          <div className="text-sm text-red-700">Críticos</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-orange-200 text-center bg-orange-50">
          <div className="text-2xl font-bold text-warning">{riskStats.high}</div>
          <div className="text-sm text-orange-700">Altos</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-blue-200 text-center bg-blue-50">
          <div className="text-2xl font-bold text-info">{riskStats.mitigating}</div>
          <div className="text-sm text-blue-700">Mitigando</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-green-200 text-center bg-green-50">
          <div className="text-2xl font-bold text-success">{riskStats.resolved}</div>
          <div className="text-sm text-green-700">Resolvidos</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4 items-center">
          <div className="flex items-center space-x-2">
            <Filter size={16} className="text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Filtros:</span>
          </div>
          
          <select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="all">Todos os níveis</option>
            <option value="low">Baixo</option>
            <option value="medium">Médio</option>
            <option value="high">Alto</option>
            <option value="critical">Crítico</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="all">Todos os status</option>
            <option value="identified">Identificado</option>
            <option value="analyzing">Analisando</option>
            <option value="mitigating">Mitigando</option>
            <option value="resolved">Resolvido</option>
          </select>
        </div>
      </div>

      {/* Risk Matrix */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 relative">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Matriz de Riscos</h3>
        <div className="grid grid-cols-5 gap-2 h-64">
          {/* Y-axis labels */}
          <div className="flex flex-col justify-between text-xs text-gray-600">
            <span>100%</span>
            <span>75%</span>
            <span>50%</span>
            <span>25%</span>
            <span>0%</span>
          </div>
          
          {/* Matrix cells */}
          {[4, 3, 2, 1, 0].map((probRow) => (
            <React.Fragment key={probRow}>
              {[0, 1, 2, 3, 4].map((impactCol) => {
                const cellRisks = filteredRisks.filter(
                  r => Math.floor(r.probability / 25) === probRow && Math.floor(r.impact / 25) === impactCol
                );
                
                const getCellColor = () => {
                  const riskLevel = probRow + impactCol;
                  if (riskLevel >= 6) return 'bg-red-100 border-red-300';
                  if (riskLevel >= 4) return 'bg-orange-100 border-orange-300';
                  if (riskLevel >= 2) return 'bg-yellow-100 border-yellow-300';
                  return 'bg-green-100 border-green-300';
                };

                return (
                  <div
                    key={`${probRow}-${impactCol}`}
                    className={`border-2 rounded p-1 ${getCellColor()}`}
                  >
                    {cellRisks.map((risk) => (
                      <div
                        key={risk.id}
                        className="w-2 h-2 bg-red-500 rounded-full mb-1"
                        title={risk.title}
                      />
                    ))}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
        
        {/* X-axis labels */}
        <div className="grid grid-cols-5 gap-2 mt-2">
          <div></div>
          <div className="text-xs text-gray-600 text-center">Muito Baixo</div>
          <div className="text-xs text-gray-600 text-center">Baixo</div>
          <div className="text-xs text-gray-600 text-center">Médio</div>
          <div className="text-xs text-gray-600 text-center">Alto</div>
          <div className="text-xs text-gray-600 text-center">Muito Alto</div>
        </div>
        
        <div className="text-center mt-2">
          <span className="text-sm text-gray-600">Impacto</span>
        </div>
        
        <div className="absolute left-2 top-1/2 transform -rotate-90 origin-center">
          <span className="text-sm text-gray-600">Probabilidade</span>
        </div>
      </div>

      {/* Risks List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredRisks.map((risk) => (
          <RiskCard 
            key={risk.id} 
            risk={risk}
            onEdit={() => handleEditRisk(risk)}
            onDelete={() => handleDeleteRisk(risk.id)}
          />
        ))}
      </div>

      {filteredRisks.length === 0 && (
        <EmptyState
          icon={AlertTriangle}
          title="Nenhum risco encontrado"
          description="Tente ajustar os filtros ou identifique novos riscos"
          action={{
            label: 'Novo Risco',
            onClick: handleNewRisk
          }}
        />
      )}

      {/* Risk Form Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingRisk(null);
        }}
        title={editingRisk ? 'Editar Risco' : 'Novo Risco'}
        size="xl"
      >
        <RiskForm
          risk={editingRisk || undefined}
          onSave={handleSaveRisk}
          onCancel={() => {
            setShowAddModal(false);
            setEditingRisk(null);
          }}
        />
      </Modal>
    </div>
  );
};
