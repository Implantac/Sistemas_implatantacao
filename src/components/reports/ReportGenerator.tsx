import React, { useState } from 'react';
import {
  FileText,
  Download,
  Calendar,
  Filter,
  TrendingUp,
  PieChart,
  BarChart3,
  LineChart,
  Table,
  Mail,
  Clock,
  Users,
  DollarSign,
  CheckCircle,
  AlertTriangle,
  Settings,
  Eye,
  Save
} from 'lucide-react';

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  type: 'financial' | 'performance' | 'activity' | 'custom';
  sections: ReportSection[];
}

interface ReportSection {
  id: string;
  type: 'chart' | 'table' | 'metric' | 'text';
  title: string;
  config: Record<string, any>;
}

interface ReportFilter {
  field: string;
  operator: string;
  value: any;
}

export const ReportGenerator: React.FC = () => {
  const [templates] = useState<ReportTemplate[]>([
    {
      id: '1',
      name: 'Relatório Financeiro',
      description: 'Receitas, despesas e lucro',
      icon: <DollarSign size={24} />,
      type: 'financial',
      sections: [
        {
          id: 's1',
          type: 'metric',
          title: 'Resumo Financeiro',
          config: { metrics: ['revenue', 'expenses', 'profit'] }
        },
        {
          id: 's2',
          type: 'chart',
          title: 'Evolução Mensal',
          config: { chartType: 'line', data: 'monthly_revenue' }
        }
      ]
    },
    {
      id: '2',
      name: 'Performance de Projetos',
      description: 'Status e métricas dos projetos',
      icon: <TrendingUp size={24} />,
      type: 'performance',
      sections: [
        {
          id: 's3',
          type: 'chart',
          title: 'Projetos por Status',
          config: { chartType: 'pie', data: 'project_status' }
        },
        {
          id: 's4',
          type: 'table',
          title: 'Lista de Projetos',
          config: { columns: ['name', 'status', 'progress', 'budget'] }
        }
      ]
    },
    {
      id: '3',
      name: 'Atividades da Equipe',
      description: 'Produtividade e tarefas',
      icon: <Users size={24} />,
      type: 'activity',
      sections: [
        {
          id: 's5',
          type: 'metric',
          title: 'Métricas de Produtividade',
          config: { metrics: ['tasks_completed', 'avg_completion_time'] }
        },
        {
          id: 's6',
          type: 'chart',
          title: 'Tarefas por Membro',
          config: { chartType: 'bar', data: 'tasks_by_user' }
        }
      ]
    }
  ]);

  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplate | null>(null);
  const [reportName, setReportName] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [filters, setFilters] = useState<ReportFilter[]>([]);
  const [schedule, setSchedule] = useState<'manual' | 'daily' | 'weekly' | 'monthly'>('manual');
  const [recipients, setRecipients] = useState<string[]>([]);
  const [showPreview, setShowPreview] = useState(false);

  const chartTypes = [
    { value: 'line', label: 'Linha', icon: <LineChart size={16} /> },
    { value: 'bar', label: 'Barra', icon: <BarChart3 size={16} /> },
    { value: 'pie', label: 'Pizza', icon: <PieChart size={16} /> },
    { value: 'table', label: 'Tabela', icon: <Table size={16} /> }
  ];

  const exportFormats = [
    { value: 'pdf', label: 'PDF', icon: <FileText size={16} /> },
    { value: 'excel', label: 'Excel', icon: <Table size={16} /> },
    { value: 'csv', label: 'CSV', icon: <FileText size={16} /> }
  ];

  const generateReport = () => {
    console.log('Generating report...', {
      template: selectedTemplate,
      name: reportName,
      dateRange,
      filters,
      schedule,
      recipients
    });

    alert(`Relatório "${reportName}" gerado com sucesso!`);
  };

  const scheduleReport = () => {
    console.log('Scheduling report...', { schedule, recipients });
    alert(`Relatório agendado: ${schedule}`);
  };

  const getSectionIcon = (type: ReportSection['type']) => {
    switch (type) {
      case 'chart':
        return <BarChart3 size={16} className="text-blue-500" />;
      case 'table':
        return <Table size={16} className="text-green-500" />;
      case 'metric':
        return <TrendingUp size={16} className="text-purple-500" />;
      default:
        return <FileText size={16} className="text-gray-500" />;
    }
  };

  return (
    <div className="h-full flex bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="w-80 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
            Templates de Relatório
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Escolha um template para começar
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {templates.map(template => (
            <button
              key={template.id}
              onClick={() => {
                setSelectedTemplate(template);
                setReportName(template.name);
              }}
              className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                selectedTemplate?.id === template.id
                  ? 'border-accent bg-accent/5'
                  : 'border-gray-200 dark:border-gray-700 hover:border-accent/50'
              }`}
            >
              <div className="flex items-start space-x-3 mb-3">
                <div className={`p-2 rounded-lg ${
                  template.type === 'financial'
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-600'
                    : template.type === 'performance'
                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600'
                    : 'bg-purple-100 dark:bg-purple-900/30 text-purple-600'
                }`}>
                  {template.icon}
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">
                    {template.name}
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {template.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                <span>{template.sections.length} seções</span>
              </div>
            </button>
          ))}

          <button className="w-full p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl hover:border-accent hover:bg-accent/5 transition-colors flex flex-col items-center justify-center space-y-2 text-gray-600 dark:text-gray-400">
            <Settings size={24} />
            <span className="font-medium text-sm">Criar Template Customizado</span>
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        {selectedTemplate ? (
          <>
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-gradient-to-br from-accent to-accent-dark rounded-xl">
                    <FileText className="text-white" size={24} />
                  </div>
                  <div>
                    <input
                      type="text"
                      value={reportName}
                      onChange={(e) => setReportName(e.target.value)}
                      className="text-xl font-bold bg-transparent border-b-2 border-transparent hover:border-accent focus:border-accent focus:outline-none text-gray-900 dark:text-white transition-colors"
                    />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {selectedTemplate.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setShowPreview(!showPreview)}
                    className="flex items-center space-x-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                  >
                    <Eye size={18} />
                    <span>Preview</span>
                  </button>

                  <button
                    onClick={generateReport}
                    className="flex items-center space-x-2 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent-dark transition-colors"
                  >
                    <Download size={18} />
                    <span>Gerar</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Período
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="date"
                      value={dateRange.start}
                      onChange={(e) =>
                        setDateRange({ ...dateRange, start: e.target.value })
                      }
                      className="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
                    />
                    <span className="text-gray-500">até</span>
                    <input
                      type="date"
                      value={dateRange.end}
                      onChange={(e) =>
                        setDateRange({ ...dateRange, end: e.target.value })
                      }
                      className="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Formato de Exportação
                  </label>
                  <div className="flex items-center space-x-2">
                    {exportFormats.map(format => (
                      <button
                        key={format.value}
                        className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-accent hover:text-white hover:border-accent transition-colors"
                      >
                        {format.icon}
                        <span className="text-sm">{format.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-4xl mx-auto space-y-6">
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                    Seções do Relatório
                  </h3>

                  <div className="space-y-4">
                    {selectedTemplate.sections.map((section, index) => (
                      <div
                        key={section.id}
                        className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <div className="p-2 bg-gray-100 dark:bg-gray-700 rounded-lg">
                              {getSectionIcon(section.type)}
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900 dark:text-white">
                                {section.title}
                              </h4>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                Tipo: {section.type}
                              </p>
                            </div>
                          </div>

                          <span className="px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-full text-xs font-medium text-gray-700 dark:text-gray-300">
                            Seção {index + 1}
                          </span>
                        </div>

                        <div className="pl-11 space-y-2">
                          {Object.entries(section.config).map(([key, value]) => (
                            <div
                              key={key}
                              className="flex items-center space-x-2 text-sm"
                            >
                              <span className="text-gray-500 dark:text-gray-400">
                                {key}:
                              </span>
                              <span className="font-medium text-gray-700 dark:text-gray-300">
                                {Array.isArray(value) ? value.join(', ') : String(value)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gradient-to-r from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20 rounded-xl p-6 border border-green-200 dark:border-green-800">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                    <Clock size={20} />
                    <span>Agendamento Automático</span>
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Frequência
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {['manual', 'daily', 'weekly', 'monthly'].map(freq => (
                          <button
                            key={freq}
                            onClick={() => setSchedule(freq as typeof schedule)}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                              schedule === freq
                                ? 'bg-accent text-white'
                                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600'
                            }`}
                          >
                            {freq === 'manual' ? 'Manual' :
                             freq === 'daily' ? 'Diário' :
                             freq === 'weekly' ? 'Semanal' : 'Mensal'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {schedule !== 'manual' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          <Mail size={16} className="inline mr-2" />
                          Destinatários
                        </label>
                        <input
                          type="text"
                          placeholder="email@exemplo.com, email2@exemplo.com"
                          className="w-full px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
                        />
                      </div>
                    )}

                    {schedule !== 'manual' && (
                      <button
                        onClick={scheduleReport}
                        className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors font-medium"
                      >
                        <Save size={18} />
                        <span>Salvar Agendamento</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <FileText className="w-20 h-20 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                Selecione um Template
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                Escolha um template de relatório para começar
              </p>
            </div>
          </div>
        )}
      </div>

      {showPreview && selectedTemplate && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Preview: {reportName}
              </h3>
              <button
                onClick={() => setShowPreview(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <FileText className="rotate-45" size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-gray-50 dark:bg-gray-900">
              <div className="max-w-4xl mx-auto space-y-6">
                {selectedTemplate.sections.map(section => (
                  <div
                    key={section.id}
                    className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm"
                  >
                    <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                      {section.title}
                    </h4>

                    {section.type === 'metric' && (
                      <div className="grid grid-cols-3 gap-4">
                        {[1, 2, 3].map(i => (
                          <div
                            key={i}
                            className="p-4 bg-gradient-to-br from-accent/10 to-accent-dark/10 rounded-lg"
                          >
                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                              Métrica {i}
                            </p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                              R$ {(Math.random() * 100000).toFixed(2)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {section.type === 'chart' && (
                      <div className="h-64 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg flex items-center justify-center">
                        <BarChart3 className="w-16 h-16 text-accent" />
                      </div>
                    )}

                    {section.type === 'table' && (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-gray-200 dark:border-gray-700">
                              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-900 dark:text-white">
                                Nome
                              </th>
                              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-900 dark:text-white">
                                Status
                              </th>
                              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-900 dark:text-white">
                                Valor
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {[1, 2, 3].map(i => (
                              <tr
                                key={i}
                                className="border-b border-gray-100 dark:border-gray-800"
                              >
                                <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                                  Item {i}
                                </td>
                                <td className="px-4 py-3">
                                  <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded text-xs font-medium">
                                    Ativo
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                                  R$ {(Math.random() * 10000).toFixed(2)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
