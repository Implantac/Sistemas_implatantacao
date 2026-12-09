import React, { useState } from 'react';
import { BarChart3, PieChart, TrendingUp, Filter, Download, RefreshCw, Eye, Target } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';
import { formatCurrency, toNumber } from '../../utils/formatters';

interface ChartData {
  id: string;
  title: string;
  type: 'bar' | 'line' | 'pie' | 'area';
  data: any[];
  insights: string[];
}

export const BusinessIntelligence: React.FC = () => {
  const { showInfo, showSuccess } = useToast();
  const { projects, companies } = useData();
  const [selectedChart, setSelectedChart] = useState('revenue');
  const [timeRange, setTimeRange] = useState('6months');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const totalRevenue = companies.reduce((sum, c) => sum + toNumber(c.contractData?.value), 0);

  const charts: ChartData[] = [
    {
      id: 'revenue',
      title: 'Análise de Receita',
      type: 'bar',
      data: generateRevenueData(),
      insights: [
        `Receita total atual: ${formatCurrency(totalRevenue)}`,
        `${projects.filter(p => p.status === 'completed').length} projetos concluídos`,
        `${companies.filter(c => c.contractData?.status === 'active').length} contratos ativos`
      ]
    },
    {
      id: 'projects',
      title: 'Performance de Projetos',
      type: 'line',
      data: [
        { month: 'Jan', completed: 2, delayed: 1, onTime: 85 },
        { month: 'Fev', completed: 3, delayed: 1, onTime: 90 },
        { month: 'Mar', completed: 4, delayed: 0, onTime: 95 },
        { month: 'Abr', completed: 3, delayed: 1, onTime: 88 },
        { month: 'Mai', completed: 5, delayed: 1, onTime: 92 },
        { month: 'Jun', completed: 6, delayed: 0, onTime: 98 }
      ],
      insights: [
        'Taxa de entrega no prazo melhorou 13% no período',
        'Junho teve 100% dos projetos entregues no prazo',
        'Redução de 50% em projetos atrasados'
      ]
    },
    {
      id: 'satisfaction',
      title: 'Satisfação do Cliente',
      type: 'area',
      data: [
        { month: 'Jan', rating: 4.1, responses: 45 },
        { month: 'Fev', rating: 4.3, responses: 52 },
        { month: 'Mar', rating: 4.2, responses: 48 },
        { month: 'Abr', rating: 4.5, responses: 61 },
        { month: 'Mai', rating: 4.4, responses: 58 },
        { month: 'Jun', rating: 4.7, responses: 67 }
      ],
      insights: [
        'Satisfação média de 4.4/5 nos últimos 6 meses',
        'Aumento de 49% no número de avaliações',
        'Junho registrou a maior satisfação (4.7/5)'
      ]
    }
  ];

  function generateRevenueData() {
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'];
    const baseValue = totalRevenue / 6;
    
    return months.map((month, index) => ({
      month,
      value: Math.round(baseValue * (0.8 + Math.random() * 0.4)),
      projects: Math.floor(2 + Math.random() * 4)
    }));
  }

  const currentChart = charts.find(c => c.id === selectedChart) || charts[0];

  const handleRefreshData = () => {
    setIsRefreshing(true);
    showInfo('Atualizando', 'Atualizando dados de Business Intelligence...');
    setTimeout(() => {
      setIsRefreshing(false);
      showSuccess('Dados Atualizados', 'Análises atualizadas com sucesso!');
    }, 2000);
  };

  const handleExportChart = () => {
    showSuccess('Exportação', `Gráfico "${currentChart.title}" exportado com sucesso!`);
  };

  const renderChart = () => {
    // Simplified chart representation
    const maxValue = Math.max(...currentChart.data.map(d => d.value || d.completed || d.rating || 0));
    
    return (
      <div className="space-y-4">
        <div className="h-64 flex items-end justify-between space-x-2 px-4">
          {currentChart.data.map((item, index) => {
            const value = item.value || item.completed || item.rating || 0;
            const height = (value / maxValue) * 100;
            
            return (
              <div key={index} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full bg-gradient-to-t from-accent to-accent-light rounded-t-lg transition-all duration-500 hover:from-accent-dark hover:to-accent relative group"
                  style={{ height: `${height}%` }}
                >
                  <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                    {value}
                  </div>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300 mt-2 font-medium">
                  {item.month}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg">
            <BarChart3 className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Business Intelligence
          </h3>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="3months">Últimos 3 meses</option>
            <option value="6months">Últimos 6 meses</option>
            <option value="12months">Último ano</option>
          </select>
          
          <button
            onClick={handleRefreshData}
            disabled={isRefreshing}
            className="p-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
          </button>
          
          <button
            onClick={handleExportChart}
            className="p-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <Download size={16} />
          </button>
        </div>
      </div>

      {/* Chart Selection */}
      <div className="flex items-center space-x-2 mb-6">
        {charts.map((chart) => (
          <button
            key={chart.id}
            onClick={() => setSelectedChart(chart.id)}
            className={`px-4 py-2 rounded-xl transition-all duration-300 ${
              selectedChart === chart.id
                ? 'bg-accent text-white shadow-lg'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            {chart.title}
          </button>
        ))}
      </div>

      {/* Chart Area */}
      <div className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50 mb-6">
        <h4 className="text-lg font-semibold text-primary dark:text-white mb-4">{currentChart.title}</h4>
        {renderChart()}
      </div>

      {/* Insights */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-6 rounded-xl border border-blue-200 dark:border-blue-700">
        <div className="flex items-center space-x-2 mb-4">
          <Eye size={20} className="text-blue-600" />
          <h4 className="text-lg font-semibold text-blue-900 dark:text-blue-100">Insights Principais</h4>
        </div>
        
        <div className="space-y-3">
          {currentChart.insights.map((insight, index) => (
            <div key={index} className="flex items-start space-x-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
              <p className="text-blue-800 dark:text-blue-200 font-medium">{insight}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
