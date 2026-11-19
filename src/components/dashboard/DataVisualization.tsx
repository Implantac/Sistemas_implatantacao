import React, { useState, useEffect } from 'react';
import { BarChart3, PieChart, TrendingUp, Activity, Target, Zap, RefreshCw } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';

interface ChartConfig {
  id: string;
  title: string;
  type: 'bar' | 'line' | 'pie' | 'area';
  dataSource: string;
  xAxis: string;
  yAxis: string;
  color: string;
}

export const DataVisualization: React.FC = () => {
  const { projects, tasks, risks } = useData();
  const { showInfo, showSuccess } = useToast();
  const [selectedChart, setSelectedChart] = useState('projects_status');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [chartData, setChartData] = useState<any[]>([]);

  const chartConfigs: ChartConfig[] = [
    {
      id: 'projects_status',
      title: 'Status dos Projetos',
      type: 'pie',
      dataSource: 'projects',
      xAxis: 'status',
      yAxis: 'count',
      color: 'blue'
    },
    {
      id: 'tasks_progress',
      title: 'Progresso das Tarefas',
      type: 'bar',
      dataSource: 'tasks',
      xAxis: 'status',
      yAxis: 'count',
      color: 'green'
    },
    {
      id: 'risks_level',
      title: 'Distribuição de Riscos',
      type: 'bar',
      dataSource: 'risks',
      xAxis: 'level',
      yAxis: 'count',
      color: 'red'
    },
    {
      id: 'budget_utilization',
      title: 'Utilização de Orçamento',
      type: 'line',
      dataSource: 'projects',
      xAxis: 'month',
      yAxis: 'budget',
      color: 'purple'
    }
  ];

  useEffect(() => {
    generateChartData();
  }, [selectedChart]);

  const generateChartData = () => {
    const config = chartConfigs.find(c => c.id === selectedChart);
    if (!config) return;

    let data: any[] = [];

    switch (config.dataSource) {
      case 'projects':
        if (config.id === 'projects_status') {
          const statusCounts = projects.reduce((acc, project) => {
            acc[project.status] = (acc[project.status] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);
          
          data = Object.entries(statusCounts).map(([status, count]) => ({
            label: status === 'in_progress' ? 'Em Andamento' :
                   status === 'completed' ? 'Concluído' :
                   status === 'review' ? 'Em Revisão' :
                   status === 'delayed' ? 'Atrasado' : 'Planejamento',
            value: count,
            color: status === 'completed' ? '#10B981' :
                   status === 'in_progress' ? '#3B82F6' :
                   status === 'review' ? '#F59E0B' :
                   status === 'delayed' ? '#EF4444' : '#6B7280'
          }));
        }
        break;
        
      case 'tasks':
        const taskStatusCounts = tasks.reduce((acc, task) => {
          acc[task.status] = (acc[task.status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        
        data = Object.entries(taskStatusCounts).map(([status, count]) => ({
          label: status === 'completed' ? 'Concluídas' :
                 status === 'in_progress' ? 'Em Andamento' :
                 status === 'blocked' ? 'Bloqueadas' : 'Pendentes',
          value: count,
          color: status === 'completed' ? '#10B981' :
                 status === 'in_progress' ? '#3B82F6' :
                 status === 'blocked' ? '#EF4444' : '#6B7280'
        }));
        break;
        
      case 'risks':
        const riskLevelCounts = risks.reduce((acc, risk) => {
          acc[risk.level] = (acc[risk.level] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        
        data = Object.entries(riskLevelCounts).map(([level, count]) => ({
          label: level === 'critical' ? 'Crítico' :
                 level === 'high' ? 'Alto' :
                 level === 'medium' ? 'Médio' : 'Baixo',
          value: count,
          color: level === 'critical' ? '#EF4444' :
                 level === 'high' ? '#F97316' :
                 level === 'medium' ? '#F59E0B' : '#10B981'
        }));
        break;
    }

    setChartData(data);
  };

  const handleRefreshData = () => {
    setIsRefreshing(true);
    showInfo('Atualizando', 'Atualizando dados do gráfico...');
    setTimeout(() => {
      generateChartData();
      setIsRefreshing(false);
      showSuccess('Dados Atualizados', 'Gráfico atualizado com sucesso!');
    }, 1000);
  };

  const renderChart = () => {
    const config = chartConfigs.find(c => c.id === selectedChart);
    if (!config || !chartData.length) return null;

    const maxValue = Math.max(...chartData.map(d => d.value));

    if (config.type === 'pie') {
      const total = chartData.reduce((sum, d) => sum + d.value, 0);
      let currentAngle = 0;

      return (
        <div className="flex items-center justify-center">
          <div className="relative w-64 h-64">
            <svg viewBox="0 0 200 200" className="w-full h-full">
              {chartData.map((item, index) => {
                const percentage = (item.value / total) * 100;
                const angle = (item.value / total) * 360;
                const startAngle = currentAngle;
                const endAngle = currentAngle + angle;
                currentAngle += angle;

                const x1 = 100 + 80 * Math.cos((startAngle - 90) * Math.PI / 180);
                const y1 = 100 + 80 * Math.sin((startAngle - 90) * Math.PI / 180);
                const x2 = 100 + 80 * Math.cos((endAngle - 90) * Math.PI / 180);
                const y2 = 100 + 80 * Math.sin((endAngle - 90) * Math.PI / 180);

                const largeArcFlag = angle > 180 ? 1 : 0;

                return (
                  <path
                    key={index}
                    d={`M 100 100 L ${x1} ${y1} A 80 80 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                    fill={item.color}
                    className="hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    <title>{`${item.label}: ${item.value} (${percentage.toFixed(1)}%)`}</title>
                  </path>
                );
              })}
            </svg>
          </div>
          
          <div className="ml-8 space-y-2">
            {chartData.map((item, index) => (
              <div key={index} className="flex items-center space-x-2">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: item.color }} />
                <span className="text-sm text-gray-700 dark:text-gray-300">{item.label}</span>
                <span className="text-sm font-bold text-primary dark:text-white">({item.value})</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // Bar chart
    return (
      <div className="h-64 flex items-end justify-between space-x-2 px-4">
        {chartData.map((item, index) => {
          const height = (item.value / maxValue) * 100;
          
          return (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div
                className="w-full rounded-t-lg transition-all duration-500 hover:opacity-80 relative group"
                style={{ 
                  height: `${height}%`,
                  backgroundColor: item.color
                }}
              >
                <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                  {item.value}
                </div>
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-300 mt-2 text-center">
                {item.label}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg">
            <BarChart3 className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Visualização de Dados
          </h3>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={selectedChart}
            onChange={(e) => setSelectedChart(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            {chartConfigs.map((config) => (
              <option key={config.id} value={config.id}>{config.title}</option>
            ))}
          </select>
          
          <button
            onClick={handleRefreshData}
            disabled={isRefreshing}
            className="p-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Chart Area */}
      <div className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50 min-h-[300px] flex items-center justify-center">
        {chartData.length > 0 ? renderChart() : (
          <div className="text-center">
            <BarChart3 className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <p className="text-gray-500 dark:text-gray-400">Carregando dados do gráfico...</p>
          </div>
        )}
      </div>
    </div>
  );
};
