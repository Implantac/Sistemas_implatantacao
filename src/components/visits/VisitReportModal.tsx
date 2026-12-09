import React, { useState, useEffect } from 'react';
import { FileText, Download, Calendar, Filter, BarChart3, Eye, Settings } from 'lucide-react';
import { VisitReportConfig, Visit } from '../../types';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { filterVisitsForReport, calculateReportStats } from '../../lib/visitReportUtils';

interface VisitReportModalProps {
  visits: Visit[];
  onGenerate: (config: VisitReportConfig) => Promise<void>;
  onClose: () => void;
}

interface ReportPreview {
  totalVisits: number;
  stats: {
    totalVisits: number;
    completedVisits: number;
    pendingVisits: number;
    cancelledVisits: number;
    totalDuration: number;
    averageDuration: number;
    visitsByStatus: { [key: string]: number };
    visitsByPriority: { [key: string]: number };
    visitsByMonth: { [key: string]: number };
  };
  preview: Array<{
    id: string;
    title: string;
    clientName: string;
    scheduledDate: string;
    status: string;
    priority: string;
    assignedTo: string;
  }>;
}

const VisitReportModal: React.FC<VisitReportModalProps> = ({
  visits,
  onGenerate,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'config' | 'preview'>('config');
  const [isGenerating, setIsGenerating] = useState(false);
  const [preview, setPreview] = useState<ReportPreview | null>(null);
  const [config, setConfig] = useState<VisitReportConfig>({
    title: 'Relatório de Visitas',
    dateRange: {
      start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0]
    },
    filters: {},
    includeFields: {
      basicInfo: true,
      checklist: false,
      attachments: false,
      comments: false,
      history: false,
      location: false
    },
    format: 'pdf'
  });

  // Gerar preview quando a configuração mudar
  useEffect(() => {
    generatePreview();
  }, [config, visits]);

  const generatePreview = async () => {
    try {
      const filteredVisits = filterVisitsForReport(visits, config);
      const stats = calculateReportStats(filteredVisits);

      setPreview({
        totalVisits: filteredVisits.length,
        stats,
        preview: filteredVisits.slice(0, 10).map(visit => ({
          id: visit.id,
          title: visit.title,
          clientName: visit.clientName,
          scheduledDate: visit.scheduledDate,
          status: visit.status,
          priority: visit.priority,
          assignedTo: visit.assignedTo?.name || 'Não atribuído'
        }))
      });
    } catch (error) {
      console.error('Error generating preview:', error);
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      await onGenerate(config);
      onClose();
    } catch (error) {
      console.error('Error generating report:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const updateFilter = (key: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      filters: {
        ...prev.filters,
        [key]: value
      }
    }));
  };

  const updateIncludeFields = (key: string, value: boolean) => {
    setConfig(prev => ({
      ...prev,
      includeFields: {
        ...prev.includeFields,
        [key]: value
      }
    }));
  };

  const tabs = [
    { id: 'config', label: 'Configuração', icon: Settings },
    { id: 'preview', label: 'Preview', icon: Eye }
  ];

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Gerar Relatório de Visitas"
      size="xl"
    >
      <div className="space-y-6">
        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'config' && (
          <div className="space-y-6">
            {/* Título do Relatório */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Título do Relatório
              </label>
              <input
                type="text"
                value={config.title}
                onChange={(e) => setConfig(prev => ({ ...prev, title: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Digite o título do relatório"
              />
            </div>

            {/* Período */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Calendar className="w-4 h-4 inline mr-1" />
                Período
              </label>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Data Inicial</label>
                  <input
                    type="date"
                    value={config.dateRange.start}
                    onChange={(e) => setConfig(prev => ({
                      ...prev,
                      dateRange: { ...prev.dateRange, start: e.target.value }
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Data Final</label>
                  <input
                    type="date"
                    value={config.dateRange.end}
                    onChange={(e) => setConfig(prev => ({
                      ...prev,
                      dateRange: { ...prev.dateRange, end: e.target.value }
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Filtros */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Filter className="w-4 h-4 inline mr-1" />
                Filtros
              </label>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Status</label>
                  <select
                    multiple
                    value={config.filters.status || []}
                    onChange={(e) => {
                      const values = Array.from(e.target.selectedOptions, option => option.value);
                      updateFilter('status', values.length > 0 ? values : undefined);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="scheduled">Agendada</option>
                    <option value="confirmed">Confirmada</option>
                    <option value="in_progress">Em Andamento</option>
                    <option value="completed">Concluída</option>
                    <option value="cancelled">Cancelada</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Prioridade</label>
                  <select
                    multiple
                    value={config.filters.priority || []}
                    onChange={(e) => {
                      const values = Array.from(e.target.selectedOptions, option => option.value);
                      updateFilter('priority', values.length > 0 ? values : undefined);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="low">Baixa</option>
                    <option value="medium">Média</option>
                    <option value="high">Alta</option>
                    <option value="critical">Crítica</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Campos a Incluir */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <BarChart3 className="w-4 h-4 inline mr-1" />
                Campos a Incluir
              </label>
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(config.includeFields).map(([key, value]) => (
                  <label key={key} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={value}
                      onChange={(e) => updateIncludeFields(key, e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700 capitalize">
                      {key === 'basicInfo' ? 'Informações Básicas' :
                       key === 'checklist' ? 'Checklist' :
                       key === 'attachments' ? 'Anexos' :
                       key === 'comments' ? 'Comentários' :
                       key === 'history' ? 'Histórico' :
                       key === 'location' ? 'Localização' : key}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Agrupamento */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Agrupar Por
              </label>
              <select
                value={config.groupBy || ''}
                onChange={(e) => setConfig(prev => ({
                  ...prev,
                  groupBy: e.target.value as any || undefined
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Sem agrupamento</option>
                <option value="status">Status</option>
                <option value="priority">Prioridade</option>
                <option value="assignee">Responsável</option>
                <option value="date">Data</option>
              </select>
            </div>

            {/* Formato */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FileText className="w-4 h-4 inline mr-1" />
                Formato do Relatório
              </label>
              <div className="flex gap-4">
                {[
                  { value: 'pdf', label: 'PDF', icon: '📄' },
                  { value: 'excel', label: 'Excel', icon: '📊' },
                  { value: 'csv', label: 'CSV', icon: '📋' }
                ].map((format) => (
                  <label key={format.value} className="flex items-center">
                    <input
                      type="radio"
                      value={format.value}
                      checked={config.format === format.value}
                      onChange={(e) => setConfig(prev => ({ ...prev, format: e.target.value as any }))}
                      className="border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">
                      {format.icon} {format.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'preview' && (
          <div className="space-y-6">
            {preview ? (
              <>
                {/* Estatísticas */}
                <div className="grid grid-cols-4 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{preview.stats.totalVisits}</div>
                    <div className="text-sm text-blue-600">Total de Visitas</div>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{preview.stats.completedVisits}</div>
                    <div className="text-sm text-green-600">Concluídas</div>
                  </div>
                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-yellow-600">{preview.stats.pendingVisits}</div>
                    <div className="text-sm text-yellow-600">Pendentes</div>
                  </div>
                  <div className="bg-red-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-red-600">{preview.stats.cancelledVisits}</div>
                    <div className="text-sm text-red-600">Canceladas</div>
                  </div>
                </div>

                {/* Preview da Tabela */}
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-3">Preview dos Dados</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Título
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Cliente
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Data
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Responsável
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {preview.preview.map((visit) => (
                          <tr key={visit.id}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {visit.title}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {visit.clientName}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {new Date(visit.scheduledDate).toLocaleDateString('pt-BR')}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                visit.status === 'completed' ? 'bg-green-100 text-green-800' :
                                visit.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                                visit.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                                'bg-yellow-100 text-yellow-800'
                              }`}>
                                {visit.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {visit.assignedTo}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {preview.totalVisits > 10 && (
                    <p className="text-sm text-gray-500 mt-2">
                      Mostrando 10 de {preview.totalVisits} visitas
                    </p>
                  )}
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-gray-500 mt-2">Gerando preview...</p>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            {isGenerating ? 'Gerando...' : 'Gerar Relatório'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default VisitReportModal;
