import React, { useState } from 'react';
import {
  Grid,
  Plus,
  X,
  Settings,
  Maximize2,
  Minimize2,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Briefcase,
  CheckCircle,
  Clock,
  AlertTriangle,
  BarChart3,
  PieChart,
  Activity,
  Calendar,
  Target,
  Zap
} from 'lucide-react';

interface Widget {
  id: string;
  type: 'metric' | 'chart' | 'list' | 'progress' | 'activity';
  title: string;
  size: 'small' | 'medium' | 'large';
  data: any;
  config?: Record<string, any>;
}

interface WidgetTemplate {
  type: Widget['type'];
  title: string;
  icon: React.ReactNode;
  defaultSize: Widget['size'];
  description: string;
}

export const DashboardWidgets: React.FC = () => {
  const [widgets, setWidgets] = useState<Widget[]>([
    {
      id: '1',
      type: 'metric',
      title: 'Receita Total',
      size: 'small',
      data: {
        value: 485230,
        change: 12.5,
        trend: 'up'
      }
    },
    {
      id: '2',
      type: 'metric',
      title: 'Projetos Ativos',
      size: 'small',
      data: {
        value: 24,
        change: -3.2,
        trend: 'down'
      }
    },
    {
      id: '3',
      type: 'chart',
      title: 'Performance Mensal',
      size: 'medium',
      data: {
        labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'],
        values: [45000, 52000, 48000, 61000, 58000, 67000]
      }
    },
    {
      id: '4',
      type: 'list',
      title: 'Tarefas Urgentes',
      size: 'medium',
      data: [
        { id: 1, title: 'Revisar contrato', priority: 'high', dueDate: '2024-01-15' },
        { id: 2, title: 'Aprovar orçamento', priority: 'high', dueDate: '2024-01-16' },
        { id: 3, title: 'Meeting com cliente', priority: 'medium', dueDate: '2024-01-17' }
      ]
    },
    {
      id: '5',
      type: 'progress',
      title: 'Metas do Trimestre',
      size: 'medium',
      data: {
        current: 67,
        target: 100,
        items: [
          { label: 'Receita', value: 85, color: 'green' },
          { label: 'Projetos', value: 65, color: 'blue' },
          { label: 'Clientes', value: 50, color: 'purple' }
        ]
      }
    }
  ]);

  const [isAddingWidget, setIsAddingWidget] = useState(false);
  const [editingWidget, setEditingWidget] = useState<string | null>(null);

  const widgetTemplates: WidgetTemplate[] = [
    {
      type: 'metric',
      title: 'Métrica KPI',
      icon: <TrendingUp size={24} />,
      defaultSize: 'small',
      description: 'Exibe uma métrica com valor e tendência'
    },
    {
      type: 'chart',
      title: 'Gráfico',
      icon: <BarChart3 size={24} />,
      defaultSize: 'medium',
      description: 'Visualização de dados em gráfico'
    },
    {
      type: 'list',
      title: 'Lista',
      icon: <CheckCircle size={24} />,
      defaultSize: 'medium',
      description: 'Lista de itens com status'
    },
    {
      type: 'progress',
      title: 'Progresso',
      icon: <Target size={24} />,
      defaultSize: 'medium',
      description: 'Barras de progresso para metas'
    },
    {
      type: 'activity',
      title: 'Atividade',
      icon: <Activity size={24} />,
      defaultSize: 'large',
      description: 'Feed de atividades recentes'
    }
  ];

  const addWidget = (template: WidgetTemplate) => {
    const newWidget: Widget = {
      id: Date.now().toString(),
      type: template.type,
      title: template.title,
      size: template.defaultSize,
      data: getDefaultData(template.type)
    };

    setWidgets([...widgets, newWidget]);
    setIsAddingWidget(false);
  };

  const getDefaultData = (type: Widget['type']) => {
    switch (type) {
      case 'metric':
        return { value: 0, change: 0, trend: 'up' };
      case 'chart':
        return { labels: [], values: [] };
      case 'list':
        return [];
      case 'progress':
        return { current: 0, target: 100, items: [] };
      case 'activity':
        return [];
      default:
        return {};
    }
  };

  const removeWidget = (id: string) => {
    setWidgets(widgets.filter(w => w.id !== id));
  };

  const toggleWidgetSize = (id: string) => {
    setWidgets(widgets.map(w => {
      if (w.id === id) {
        const sizes: Widget['size'][] = ['small', 'medium', 'large'];
        const currentIndex = sizes.indexOf(w.size);
        const nextIndex = (currentIndex + 1) % sizes.length;
        return { ...w, size: sizes[nextIndex] };
      }
      return w;
    }));
  };

  const refreshWidget = (id: string) => {
    console.log('Refreshing widget:', id);
  };

  const getWidgetClassName = (size: Widget['size']) => {
    switch (size) {
      case 'small':
        return 'col-span-1';
      case 'medium':
        return 'col-span-2';
      case 'large':
        return 'col-span-3';
      default:
        return 'col-span-1';
    }
  };

  const renderMetricWidget = (widget: Widget) => (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="p-3 bg-gradient-to-br from-accent/20 to-accent-dark/20 rounded-xl">
          <DollarSign className="text-accent" size={24} />
        </div>
        <div className={`flex items-center space-x-1 ${
          widget.data.trend === 'up' ? 'text-green-500' : 'text-red-500'
        }`}>
          {widget.data.trend === 'up' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          <span className="text-sm font-bold">{Math.abs(widget.data.change)}%</span>
        </div>
      </div>
      <div className="flex-1">
        <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          {widget.data.value.toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
          })}
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          vs. mês anterior
        </p>
      </div>
    </div>
  );

  const renderChartWidget = (widget: Widget) => (
    <div className="h-full flex flex-col">
      <div className="flex-1 relative">
        <div className="absolute inset-0 flex items-end justify-around p-4">
          {widget.data.values.map((value: number, index: number) => {
            const maxValue = Math.max(...widget.data.values);
            const height = (value / maxValue) * 100;
            return (
              <div key={index} className="flex flex-col items-center flex-1 mx-1">
                <div className="relative w-full group">
                  <div
                    className="w-full bg-gradient-to-t from-accent to-accent-dark rounded-t-lg transition-all duration-300 hover:opacity-80"
                    style={{ height: `${height}%`, minHeight: '20px' }}
                  >
                    <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                      {value.toLocaleString('pt-BR')}
                    </div>
                  </div>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  {widget.data.labels[index]}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderListWidget = (widget: Widget) => (
    <div className="space-y-2">
      {widget.data.map((item: any) => (
        <div
          key={item.id}
          className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          <div className="flex items-center space-x-3 flex-1">
            <div className={`w-2 h-2 rounded-full ${
              item.priority === 'high' ? 'bg-red-500' :
              item.priority === 'medium' ? 'bg-yellow-500' : 'bg-blue-500'
            }`} />
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {item.title}
            </span>
          </div>
          <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
            <Clock size={14} />
            <span>{new Date(item.dueDate).toLocaleDateString('pt-BR')}</span>
          </div>
        </div>
      ))}
    </div>
  );

  const renderProgressWidget = (widget: Widget) => (
    <div className="space-y-4">
      <div className="text-center">
        <div className="relative inline-flex items-center justify-center w-32 h-32">
          <svg className="transform -rotate-90 w-32 h-32">
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              className="text-gray-200 dark:text-gray-700"
            />
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              strokeDasharray={`${2 * Math.PI * 56}`}
              strokeDashoffset={`${2 * Math.PI * 56 * (1 - widget.data.current / 100)}`}
              className="text-accent transition-all duration-500"
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">
              {widget.data.current}%
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              de {widget.data.target}%
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {widget.data.items.map((item: any, index: number) => (
          <div key={index}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {item.label}
              </span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">
                {item.value}%
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-500 bg-${item.color}-500`}
                style={{ width: `${item.value}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Dashboard Personalizado
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {widgets.length} widgets ativos
          </p>
        </div>

        <button
          onClick={() => setIsAddingWidget(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent-dark transition-colors"
        >
          <Plus size={20} />
          <span>Adicionar Widget</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {widgets.map(widget => (
          <div
            key={widget.id}
            className={`${getWidgetClassName(widget.size)} bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm hover:shadow-md transition-all`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {widget.title}
              </h3>

              <div className="flex items-center space-x-1">
                <button
                  onClick={() => refreshWidget(widget.id)}
                  className="p-2 text-gray-400 hover:text-accent hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  title="Atualizar"
                >
                  <RefreshCw size={16} />
                </button>

                <button
                  onClick={() => toggleWidgetSize(widget.id)}
                  className="p-2 text-gray-400 hover:text-accent hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  title="Redimensionar"
                >
                  {widget.size === 'large' ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>

                <button
                  onClick={() => setEditingWidget(widget.id)}
                  className="p-2 text-gray-400 hover:text-accent hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  title="Configurar"
                >
                  <Settings size={16} />
                </button>

                <button
                  onClick={() => removeWidget(widget.id)}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  title="Remover"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="h-full">
              {widget.type === 'metric' && renderMetricWidget(widget)}
              {widget.type === 'chart' && renderChartWidget(widget)}
              {widget.type === 'list' && renderListWidget(widget)}
              {widget.type === 'progress' && renderProgressWidget(widget)}
            </div>
          </div>
        ))}

        <button
          onClick={() => setIsAddingWidget(true)}
          className="col-span-1 min-h-[200px] border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-2xl hover:border-accent hover:bg-accent/5 transition-colors flex flex-col items-center justify-center space-y-3 text-gray-600 dark:text-gray-400 hover:text-accent"
        >
          <Plus size={32} />
          <span className="font-medium">Adicionar Widget</span>
        </button>
      </div>

      {isAddingWidget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[80vh] flex flex-col overflow-hidden">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-br from-accent to-accent-dark rounded-lg">
                  <Grid className="text-white" size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    Adicionar Widget
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Escolha um tipo de widget para adicionar
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddingWidget(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-2 gap-4">
                {widgetTemplates.map((template, index) => (
                  <button
                    key={index}
                    onClick={() => addWidget(template)}
                    className="flex flex-col items-start p-6 border-2 border-gray-200 dark:border-gray-700 rounded-xl hover:border-accent hover:bg-accent/5 transition-all text-left group"
                  >
                    <div className="p-4 bg-gradient-to-br from-accent/20 to-accent-dark/20 rounded-xl mb-4 group-hover:scale-110 transition-transform">
                      {template.icon}
                    </div>
                    <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                      {template.title}
                    </h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {template.description}
                    </p>
                    <div className="mt-4 px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-full text-xs font-medium text-gray-700 dark:text-gray-300">
                      Tamanho: {template.defaultSize}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
