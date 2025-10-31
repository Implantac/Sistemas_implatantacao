import React, { useState } from 'react';
import { FileText, Download, Calendar, BarChart3, TrendingUp, Users } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { PageHeader } from '../layout/PageHeader';

export const Reports: React.FC = () => {
  const { showSuccess, showInfo } = useToast();
  const [selectedPeriod, setSelectedPeriod] = useState('current_month');
  const [selectedReport, setSelectedReport] = useState('progress');

  const reportTypes = [
    { id: 'progress', name: 'Relatório de Progresso', icon: TrendingUp, description: 'Acompanhamento detalhado do progresso dos projetos' },
    { id: 'financial', name: 'Relatório Financeiro', icon: BarChart3, description: 'Análise de custos e orçamentos' },
    { id: 'team', name: 'Relatório de Equipe', icon: Users, description: 'Performance e alocação da equipe' },
    { id: 'risks', name: 'Relatório de Riscos', icon: FileText, description: 'Status e mitigação de riscos' }
  ];

  const recentReports = [
    {
      id: '1',
      name: 'Relatório Semanal - Semana 10',
      type: 'Progresso',
      date: '2024-03-08',
      size: '2.3 MB',
      format: 'PDF'
    },
    {
      id: '2',
      name: 'Análise Financeira - Março',
      type: 'Financeiro',
      date: '2024-03-01',
      size: '1.8 MB',
      format: 'Excel'
    },
    {
      id: '3',
      name: 'Performance da Equipe - Q1',
      type: 'Equipe',
      date: '2024-02-28',
      size: '3.1 MB',
      format: 'PDF'
    },
    {
      id: '4',
      name: 'Análise de Riscos - Fevereiro',
      type: 'Riscos',
      date: '2024-02-25',
      size: '1.5 MB',
      format: 'PDF'
    }
  ];

  const generateReport = () => {
    showInfo('Gerando Relatório', `Gerando relatório de ${selectedReport} para o período ${selectedPeriod}...`);
    setTimeout(() => {
      showSuccess('Relatório Gerado', 'Seu relatório foi gerado com sucesso e está pronto para download!');
    }, 2000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Relatórios e Análises"
        description="Gere relatórios personalizados e análises detalhadas"
        breadcrumbs={[
          { label: 'Dashboard', onClick: () => {} },
          { label: 'Relatórios' }
        ]}
        actions={
          <button
            onClick={generateReport}
            className="bg-accent text-white px-4 py-2 rounded-lg hover:bg-accent-dark transition-colors flex items-center space-x-2"
          >
            <FileText size={20} />
            <span>Gerar Relatório</span>
          </button>
        }
      />

      {/* Report Generator */}
      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <h3 className="text-lg font-semibold text-primary mb-6">Gerador de Relatórios</h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Report Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Tipo de Relatório</label>
            <div className="space-y-2">
              {reportTypes.map((report) => {
                const Icon = report.icon;
                return (
                  <label
                    key={report.id}
                    className={`flex items-center p-3 border rounded-lg cursor-pointer transition-all ${
                      selectedReport === report.id
                        ? 'border-accent bg-accent-light'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="report"
                      value={report.id}
                      checked={selectedReport === report.id}
                      onChange={(e) => setSelectedReport(e.target.value)}
                      className="sr-only"
                    />
                    <Icon size={20} className={selectedReport === report.id ? 'text-accent' : 'text-gray-500'} />
                    <div className="ml-3">
                      <div className="font-medium text-primary">{report.name}</div>
                      <div className="text-sm text-gray-600">{report.description}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Period and Format Selection */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Período</label>
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
              >
                <option value="current_week">Semana Atual</option>
                <option value="current_month">Mês Atual</option>
                <option value="last_month">Mês Anterior</option>
                <option value="current_quarter">Trimestre Atual</option>
                <option value="custom">Período Personalizado</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Formato</label>
              <div className="grid grid-cols-2 gap-3">
                <button className="flex items-center justify-center p-3 border border-gray-300 rounded-lg hover:border-accent hover:bg-accent-light transition-colors">
                  <FileText size={16} className="mr-2 text-danger" />
                  <span className="text-sm">PDF</span>
                </button>
                <button className="flex items-center justify-center p-3 border border-gray-300 rounded-lg hover:border-accent hover:bg-accent-light transition-colors">
                  <BarChart3 size={16} className="mr-2 text-success" />
                  <span className="text-sm">Excel</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Incluir</label>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input type="checkbox" className="rounded border-gray-300 text-accent focus:ring-accent" defaultChecked />
                  <span className="ml-2 text-sm text-gray-700">Gráficos e visualizações</span>
                </label>
                <label className="flex items-center">
                  <input type="checkbox" className="rounded border-gray-300 text-accent focus:ring-accent" defaultChecked />
                  <span className="ml-2 text-sm text-gray-700">Dados detalhados</span>
                </label>
                <label className="flex items-center">
                  <input type="checkbox" className="rounded border-gray-300 text-accent focus:ring-accent" />
                  <span className="ml-2 text-sm text-gray-700">Análise comparativa</span>
                </label>
                <label className="flex items-center">
                  <input type="checkbox" className="rounded border-gray-300 text-accent focus:ring-accent" />
                  <span className="ml-2 text-sm text-gray-700">Recomendações</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Reports */}
      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-primary">Relatórios Recentes</h3>
          <button className="text-sm text-accent hover:text-accent-dark font-medium">
            Ver todos
          </button>
        </div>

        <div className="space-y-3">
          {recentReports.map((report) => (
            <div key={report.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FileText size={16} className="text-info" />
                </div>
                <div>
                  <h4 className="font-medium text-primary">{report.name}</h4>
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <span>{report.type}</span>
                    <span>•</span>
                    <span>{new Date(report.date).toLocaleDateString('pt-BR')}</span>
                    <span>•</span>
                    <span>{report.size}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                  {report.format}
                </span>
                <button className="p-2 text-gray-500 hover:text-accent hover:bg-accent-light rounded-lg transition-colors">
                  <Download size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200 text-center">
          <div className="p-3 bg-blue-100 rounded-full inline-block mb-3">
            <FileText className="h-6 w-6 text-info" />
          </div>
          <div className="text-2xl font-bold text-primary mb-1">47</div>
          <div className="text-sm text-gray-600">Relatórios Gerados</div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 text-center">
          <div className="p-3 bg-green-100 rounded-full inline-block mb-3">
            <TrendingUp className="h-6 w-6 text-success" />
          </div>
          <div className="text-2xl font-bold text-primary mb-1">98%</div>
          <div className="text-sm text-gray-600">Taxa de Entrega</div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 text-center">
          <div className="p-3 bg-orange-100 rounded-full inline-block mb-3">
            <Calendar className="h-6 w-6 text-warning" />
          </div>
          <div className="text-2xl font-bold text-primary mb-1">12</div>
          <div className="text-sm text-gray-600">Relatórios Agendados</div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 text-center">
          <div className="p-3 bg-purple-100 rounded-full inline-block mb-3">
            <Download className="h-6 w-6 text-violet" />
          </div>
          <div className="text-2xl font-bold text-primary mb-1">156</div>
          <div className="text-sm text-gray-600">Downloads</div>
        </div>
      </div>
    </div>
  );
};