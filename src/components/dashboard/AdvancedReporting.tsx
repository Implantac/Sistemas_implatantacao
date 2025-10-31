import React, { useState } from 'react';
import { FileText, Download, Calendar, BarChart3, TrendingUp, Users, Filter, Eye, Settings } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: 'executive' | 'operational' | 'financial' | 'compliance';
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly';
  format: 'pdf' | 'excel' | 'powerpoint';
  recipients: string[];
  lastGenerated?: string;
  isActive: boolean;
}

export const AdvancedReporting: React.FC = () => {
  const { showSuccess, showInfo } = useToast();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showScheduler, setShowScheduler] = useState(false);

  const [reportTemplates] = useState<ReportTemplate[]>([
    {
      id: '1',
      name: 'Dashboard Executivo Semanal',
      description: 'Relatório executivo com KPIs principais e tendências',
      category: 'executive',
      frequency: 'weekly',
      format: 'pdf',
      recipients: ['diretoria@empresa.com', 'gerencia@empresa.com'],
      lastGenerated: '2024-03-10T08:00:00Z',
      isActive: true
    },
    {
      id: '2',
      name: 'Análise Financeira Mensal',
      description: 'Relatório detalhado de custos, orçamentos e ROI',
      category: 'financial',
      frequency: 'monthly',
      format: 'excel',
      recipients: ['financeiro@empresa.com'],
      lastGenerated: '2024-03-01T09:00:00Z',
      isActive: true
    },
    {
      id: '3',
      name: 'Compliance e Auditoria',
      description: 'Status de conformidade e logs de auditoria',
      category: 'compliance',
      frequency: 'quarterly',
      format: 'pdf',
      recipients: ['compliance@empresa.com', 'auditoria@empresa.com'],
      lastGenerated: '2024-01-01T10:00:00Z',
      isActive: true
    },
    {
      id: '4',
      name: 'Performance Operacional',
      description: 'Métricas operacionais e produtividade da equipe',
      category: 'operational',
      frequency: 'weekly',
      format: 'powerpoint',
      recipients: ['operacoes@empresa.com'],
      lastGenerated: '2024-03-08T14:00:00Z',
      isActive: false
    }
  ]);

  const getCategoryColor = (category: ReportTemplate['category']) => {
    switch (category) {
      case 'executive':
        return 'from-purple-500 to-purple-600';
      case 'financial':
        return 'from-green-500 to-green-600';
      case 'compliance':
        return 'from-blue-500 to-blue-600';
      case 'operational':
        return 'from-orange-500 to-orange-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const getCategoryIcon = (category: ReportTemplate['category']) => {
    switch (category) {
      case 'executive':
        return <TrendingUp size={20} className="text-purple-600" />;
      case 'financial':
        return <BarChart3 size={20} className="text-green-600" />;
      case 'compliance':
        return <FileText size={20} className="text-blue-600" />;
      case 'operational':
        return <Users size={20} className="text-orange-600" />;
      default:
        return <FileText size={20} className="text-gray-600" />;
    }
  };

  const getFormatIcon = (format: ReportTemplate['format']) => {
    switch (format) {
      case 'pdf':
        return <FileText size={16} className="text-red-500" />;
      case 'excel':
        return <BarChart3 size={16} className="text-green-500" />;
      case 'powerpoint':
        return <Eye size={16} className="text-orange-500" />;
      default:
        return <FileText size={16} className="text-gray-500" />;
    }
  };

  const handleGenerateReport = (template: ReportTemplate) => {
    showInfo('Gerando Relatório', `Gerando ${template.name}...`);
    setTimeout(() => {
      showSuccess('Relatório Gerado', `${template.name} foi gerado e enviado com sucesso!`);
    }, 3000);
  };

  const handleScheduleReport = (template: ReportTemplate) => {
    showInfo('Agendamento', `Configurando agendamento para ${template.name}...`);
    setShowScheduler(true);
  };

  const filteredTemplates = selectedCategory === 'all' 
    ? reportTemplates 
    : reportTemplates.filter(t => t.category === selectedCategory);

  const activeReports = reportTemplates.filter(t => t.isActive).length;
  const totalRecipients = new Set(reportTemplates.flatMap(t => t.recipients)).size;

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg">
            <FileText className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Relatórios Avançados
          </h3>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="all">Todas as Categorias</option>
            <option value="executive">Executivo</option>
            <option value="financial">Financeiro</option>
            <option value="operational">Operacional</option>
            <option value="compliance">Compliance</option>
          </select>
          
          <button
            onClick={() => showInfo('Novo Template', 'Criando novo template de relatório...')}
            className="bg-accent text-white px-4 py-2 rounded-lg hover:bg-accent-dark transition-colors flex items-center space-x-2"
          >
            <FileText size={16} />
            <span>Novo Template</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-xl border border-blue-200 dark:border-blue-700">
          <div className="flex items-center space-x-3">
            <FileText size={24} className="text-blue-600" />
            <div>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{activeReports}</div>
              <div className="text-sm text-blue-700 dark:text-blue-300">Relatórios Ativos</div>
            </div>
          </div>
        </div>

        <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-xl border border-green-200 dark:border-green-700">
          <div className="flex items-center space-x-3">
            <Users size={24} className="text-green-600" />
            <div>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">{totalRecipients}</div>
              <div className="text-sm text-green-700 dark:text-green-300">Destinatários</div>
            </div>
          </div>
        </div>

        <div className="bg-purple-50 dark:bg-purple-900/20 p-6 rounded-xl border border-purple-200 dark:border-purple-700">
          <div className="flex items-center space-x-3">
            <Calendar size={24} className="text-purple-600" />
            <div>
              <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">{reportTemplates.length}</div>
              <div className="text-sm text-purple-700 dark:text-purple-300">Templates</div>
            </div>
          </div>
        </div>
      </div>

      {/* Report Templates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredTemplates.map((template) => (
          <div key={template.id} className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50 hover:shadow-lg transition-all duration-300">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start space-x-3">
                <div className={`p-3 bg-gradient-to-br ${getCategoryColor(template.category)} rounded-xl shadow-lg`}>
                  {getCategoryIcon(template.category)}
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-primary dark:text-white">{template.name}</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{template.description}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                {getFormatIcon(template.format)}
                <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                  template.isActive 
                    ? 'bg-green-100 text-green-800 border border-green-200' 
                    : 'bg-gray-100 text-gray-800 border border-gray-200'
                }`}>
                  {template.isActive ? 'Ativo' : 'Inativo'}
                </span>
              </div>
            </div>

            <div className="space-y-3 mb-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-300">Frequência:</span>
                <span className="font-medium text-primary dark:text-white capitalize">
                  {template.frequency === 'daily' ? 'Diário' :
                   template.frequency === 'weekly' ? 'Semanal' :
                   template.frequency === 'monthly' ? 'Mensal' : 'Trimestral'}
                </span>
              </div>
              
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-300">Destinatários:</span>
                <span className="font-medium text-primary dark:text-white">{template.recipients.length}</span>
              </div>
              
              {template.lastGenerated && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-300">Último Gerado:</span>
                  <span className="font-medium text-primary dark:text-white">
                    {new Date(template.lastGenerated).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleGenerateReport(template)}
                className="flex-1 bg-accent text-white py-2 px-4 rounded-lg hover:bg-accent-dark transition-colors text-sm font-medium"
              >
                Gerar Agora
              </button>
              <button
                onClick={() => handleScheduleReport(template)}
                className="p-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-colors"
                title="Agendar"
              >
                <Calendar size={16} />
              </button>
              <button
                onClick={() => showInfo('Configurações', `Configurando template: ${template.name}`)}
                className="p-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-colors"
                title="Configurar"
              >
                <Settings size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};