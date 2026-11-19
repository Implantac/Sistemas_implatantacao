import React, { useEffect, useMemo, useState } from 'react';
import { FileText, Download, Calendar, BarChart3, TrendingUp, Users, Trash2, ShieldAlert } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { PageHeader } from '../layout/PageHeader';
import { api } from '../../services/api';
import { useData } from '../../contexts/DataContext';
import { canViewProjectFinancials } from '../../utils/permissions';
import type { User } from '../../types';

type ReportFormat = 'pdf' | 'excel' | 'csv';

interface GeneratedReportItem {
  id: string;
  name: string;
  type: string;
  date: string;
  size: string;
  format: string;
}

interface ScheduledReportItem {
  id: string;
  schedule: 'daily' | 'weekly' | 'monthly';
  email?: string;
  createdAt: string;
  nextRun: string;
  lastRun: string | null;
  active: boolean;
  config: {
    title: string;
  };
}

interface ReportsProps {
  userRole?: User['role'];
}

export const Reports: React.FC<ReportsProps> = ({ userRole = 'trainee' }) => {
  const { showSuccess, showInfo, showError } = useToast();
  const { visits } = useData();
  const canAccessReports = canViewProjectFinancials(userRole);
  const [selectedPeriod, setSelectedPeriod] = useState('current_month');
  const [selectedReport, setSelectedReport] = useState('progress');
  const [selectedFormat, setSelectedFormat] = useState<ReportFormat>('pdf');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);
  const [recentReports, setRecentReports] = useState<GeneratedReportItem[]>([]);
  const [scheduledReports, setScheduledReports] = useState<ScheduledReportItem[]>([]);
  const [scheduleFrequency, setScheduleFrequency] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [scheduleEmail, setScheduleEmail] = useState('');
  const [templatesLoaded, setTemplatesLoaded] = useState(false);

  const reportTypes = [
    { id: 'progress', name: 'Relatório de Progresso', icon: TrendingUp, description: 'Acompanhamento detalhado do progresso dos projetos' },
    { id: 'financial', name: 'Relatório Financeiro', icon: BarChart3, description: 'Análise de custos e orçamentos' },
    { id: 'team', name: 'Relatório de Equipe', icon: Users, description: 'Performance e alocação da equipe' },
    { id: 'risks', name: 'Relatório de Riscos', icon: FileText, description: 'Status e mitigação de riscos' }
  ];

  const periodMap: Record<string, number> = {
    current_week: 7,
    current_month: 30,
    last_month: 30,
    current_quarter: 90,
    custom: 30
  };

  const selectedReportLabel = reportTypes.find(r => r.id === selectedReport)?.name || 'Relatório';

  const reportStats = useMemo(() => {
    const completedVisits = visits.filter(v => v.status === 'completed').length;
    const completionRate = visits.length > 0 ? Math.round((completedVisits / visits.length) * 100) : 0;

    return {
      generated: recentReports.length,
      deliveryRate: completionRate,
      scheduled: scheduledReports.length,
      downloads: recentReports.reduce((acc) => acc + 1, 0)
    };
  }, [recentReports, scheduledReports.length, visits]);

  useEffect(() => {
    const stored = localStorage.getItem('generatedVisitReports');
    if (stored) {
      try {
        setRecentReports(JSON.parse(stored));
      } catch {
        setRecentReports([]);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('generatedVisitReports', JSON.stringify(recentReports));
  }, [recentReports]);

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        await api.visitReports.getTemplates();
        setTemplatesLoaded(true);
      } catch {
        setTemplatesLoaded(false);
      }
    };
    loadTemplates();
  }, []);

  useEffect(() => {
    const loadSchedules = async () => {
      try {
        const schedules = await api.visitReports.listSchedules();
        setScheduledReports(schedules);
      } catch {
        setScheduledReports([]);
      }
    };
    loadSchedules();
  }, []);

  const getDateRange = (period: string) => {
    const days = periodMap[period] ?? 30;
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    return {
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0]
    };
  };

  const generateReport = async () => {
    setIsGenerating(true);
    showInfo('Gerando Relatório', `Gerando ${selectedReportLabel}...`);
    try {
      const config = {
        title: selectedReportLabel,
        dateRange: getDateRange(selectedPeriod),
        filters: {},
        includeFields: {
          basicInfo: true,
          checklist: true,
          attachments: true,
          comments: false,
          history: false,
          location: false
        },
        format: selectedFormat
      };

      await api.visitReports.preview(config);
      const blob = await api.visitReports.generate(config);
      const url = URL.createObjectURL(blob);
      const extension = selectedFormat === 'excel' ? 'xlsx' : selectedFormat;
      const filename = `${selectedReport.replace(/\s+/g, '-').toLowerCase()}-${new Date().toISOString().split('T')[0]}.${extension}`;

      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);

      const sizeMb = `${(blob.size / (1024 * 1024)).toFixed(2)} MB`;
      const reportItem: GeneratedReportItem = {
        id: crypto.randomUUID(),
        name: selectedReportLabel,
        type: selectedReportLabel.replace('Relatório de ', ''),
        date: new Date().toISOString(),
        size: sizeMb,
        format: selectedFormat.toUpperCase()
      };

      setRecentReports((prev) => [reportItem, ...prev].slice(0, 10));
      showSuccess('Relatório Gerado', 'Download iniciado com sucesso.');
    } catch (error) {
      console.error('Error generating report:', error);
      showError('Erro', 'Não foi possível gerar o relatório.');
    } finally {
      setIsGenerating(false);
    }
  };

  const scheduleReport = async () => {
    setIsScheduling(true);
    try {
      const config = {
        title: selectedReportLabel,
        dateRange: getDateRange(selectedPeriod),
        filters: {},
        includeFields: {
          basicInfo: true,
          checklist: true,
          attachments: true,
          comments: false,
          history: false,
          location: false
        },
        format: selectedFormat
      };

      await api.visitReports.schedule({
        config,
        schedule: scheduleFrequency,
        email: scheduleEmail.trim() || undefined
      });

      const schedules = await api.visitReports.listSchedules();
      setScheduledReports(schedules);
      showSuccess('Relatório agendado', 'Agendamento criado com sucesso.');
    } catch (error) {
      console.error('Error scheduling report:', error);
      showError('Erro', 'Não foi possível agendar o relatório.');
    } finally {
      setIsScheduling(false);
    }
  };

  const deleteSchedule = async (id: string) => {
    try {
      await api.visitReports.deleteSchedule(id);
      setScheduledReports((prev) => prev.filter((item) => item.id !== id));
      showSuccess('Agendamento removido', 'O agendamento foi cancelado.');
    } catch (error) {
      console.error('Error deleting schedule:', error);
      showError('Erro', 'Não foi possível remover o agendamento.');
    }
  };

  if (!canAccessReports) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Relatórios e Análises"
          description="Acesso restrito para seu perfil de usuário"
          breadcrumbs={[
            { label: 'Dashboard', onClick: () => {} },
            { label: 'Relatórios' }
          ]}
        />

        <div className="bg-white p-8 rounded-xl border border-gray-200 text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-amber-500 mb-4" />
          <h3 className="text-lg font-semibold text-primary mb-2">Acesso restrito</h3>
          <p className="text-gray-600">
            Apenas administradores e gerentes de projeto podem visualizar relatórios.
          </p>
        </div>
      </div>
    );
  }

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
            disabled={isGenerating}
            className="bg-accent text-white px-4 py-2 rounded-lg hover:bg-accent-dark transition-colors flex items-center space-x-2"
          >
            <FileText size={20} />
            <span>{isGenerating ? 'Gerando...' : 'Gerar Relatório'}</span>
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
                <button
                  onClick={() => setSelectedFormat('pdf')}
                  className={`flex items-center justify-center p-3 border rounded-lg transition-colors ${selectedFormat === 'pdf' ? 'border-accent bg-accent-light' : 'border-gray-300 hover:border-accent hover:bg-accent-light'}`}
                >
                  <FileText size={16} className="mr-2 text-danger" />
                  <span className="text-sm">PDF</span>
                </button>
                <button
                  onClick={() => setSelectedFormat('excel')}
                  className={`flex items-center justify-center p-3 border rounded-lg transition-colors ${selectedFormat === 'excel' ? 'border-accent bg-accent-light' : 'border-gray-300 hover:border-accent hover:bg-accent-light'}`}
                >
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

      {/* Schedule Reports */}
      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <h3 className="text-lg font-semibold text-primary mb-4">Agendamento de Relatórios</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            value={scheduleFrequency}
            onChange={(e) => setScheduleFrequency(e.target.value as 'daily' | 'weekly' | 'monthly')}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="daily">Diário</option>
            <option value="weekly">Semanal</option>
            <option value="monthly">Mensal</option>
          </select>
          <input
            type="email"
            value={scheduleEmail}
            onChange={(e) => setScheduleEmail(e.target.value)}
            placeholder="email@exemplo.com (opcional)"
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
          />
          <button
            onClick={scheduleReport}
            disabled={isScheduling}
            className="bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition-colors"
          >
            {isScheduling ? 'Agendando...' : 'Agendar Atual'}
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {scheduledReports.length === 0 && (
            <p className="text-sm text-gray-500">Nenhum relatório agendado.</p>
          )}
          {scheduledReports.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
              <div>
                <p className="text-sm font-medium text-primary">{item.config?.title || 'Relatório'}</p>
                <p className="text-xs text-gray-600">
                  {item.schedule} • Próxima execução: {new Date(item.nextRun).toLocaleString('pt-BR')}
                </p>
              </div>
              <button
                onClick={() => deleteSchedule(item.id)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                title="Cancelar agendamento"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Reports */}
      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-primary">Relatórios Recentes</h3>
          <span className={`text-sm font-medium ${templatesLoaded ? 'text-green-600' : 'text-yellow-600'}`}>
            {templatesLoaded ? 'Templates online' : 'Templates indisponíveis'}
          </span>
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
          <div className="text-2xl font-bold text-primary mb-1">{reportStats.generated}</div>
          <div className="text-sm text-gray-600">Relatórios Gerados</div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 text-center">
          <div className="p-3 bg-green-100 rounded-full inline-block mb-3">
            <TrendingUp className="h-6 w-6 text-success" />
          </div>
          <div className="text-2xl font-bold text-primary mb-1">{reportStats.deliveryRate}%</div>
          <div className="text-sm text-gray-600">Taxa de Entrega</div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 text-center">
          <div className="p-3 bg-orange-100 rounded-full inline-block mb-3">
            <Calendar className="h-6 w-6 text-warning" />
          </div>
          <div className="text-2xl font-bold text-primary mb-1">{reportStats.scheduled}</div>
          <div className="text-sm text-gray-600">Relatórios Agendados</div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 text-center">
          <div className="p-3 bg-purple-100 rounded-full inline-block mb-3">
            <Download className="h-6 w-6 text-violet" />
          </div>
          <div className="text-2xl font-bold text-primary mb-1">{reportStats.downloads}</div>
          <div className="text-sm text-gray-600">Downloads</div>
        </div>
      </div>
    </div>
  );
};
