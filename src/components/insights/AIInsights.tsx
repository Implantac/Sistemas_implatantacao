import React, { useState, useEffect } from 'react';
import {
  Brain,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Lightbulb,
  Target,
  Clock,
  DollarSign,
  Users,
  Zap,
  CheckCircle,
  XCircle,
  Info,
  ArrowRight,
  Sparkles
} from 'lucide-react';

interface Insight {
  id: string;
  type: 'opportunity' | 'risk' | 'trend' | 'recommendation' | 'achievement';
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high';
  confidence: number;
  metrics?: {
    label: string;
    value: string;
    trend?: 'up' | 'down' | 'stable';
  }[];
  actions?: {
    label: string;
    onClick: () => void;
  }[];
  timestamp: Date;
}

export const AIInsights: React.FC = () => {
  const [insights, setInsights] = useState<Insight[]>([
    {
      id: '1',
      type: 'opportunity',
      title: 'Oportunidade de Crescimento Identificada',
      description: 'Os projetos do setor de tecnologia estão 35% acima da média. Considere aumentar o investimento nesta área.',
      impact: 'high',
      confidence: 92,
      metrics: [
        { label: 'ROI Esperado', value: '+45%', trend: 'up' },
        { label: 'Crescimento', value: '35%', trend: 'up' }
      ],
      actions: [
        { label: 'Ver Análise Completa', onClick: () => {} },
        { label: 'Criar Plano de Ação', onClick: () => {} }
      ],
      timestamp: new Date(Date.now() - 1000 * 60 * 30)
    },
    {
      id: '2',
      type: 'risk',
      title: 'Risco de Atraso em Projeto Crítico',
      description: 'O projeto "Sistema ERP" está com 3 tarefas críticas atrasadas. Alto risco de não cumprir o prazo.',
      impact: 'high',
      confidence: 87,
      metrics: [
        { label: 'Tarefas Atrasadas', value: '3', trend: 'down' },
        { label: 'Impacto no Prazo', value: '-12 dias', trend: 'down' }
      ],
      actions: [
        { label: 'Ver Projeto', onClick: () => {} },
        { label: 'Realocar Recursos', onClick: () => {} }
      ],
      timestamp: new Date(Date.now() - 1000 * 60 * 60)
    },
    {
      id: '3',
      type: 'trend',
      title: 'Tendência Positiva na Produtividade',
      description: 'A produtividade da equipe aumentou 28% nas últimas 4 semanas. Padrão consistente detectado.',
      impact: 'medium',
      confidence: 94,
      metrics: [
        { label: 'Aumento', value: '+28%', trend: 'up' },
        { label: 'Tarefas/Dia', value: '12.5', trend: 'up' }
      ],
      timestamp: new Date(Date.now() - 1000 * 60 * 120)
    },
    {
      id: '4',
      type: 'recommendation',
      title: 'Recomendação: Automatizar Processo',
      description: 'Detectamos 15 tarefas repetitivas mensais que podem ser automatizadas, economizando ~40h/mês.',
      impact: 'medium',
      confidence: 85,
      metrics: [
        { label: 'Tempo Economizado', value: '40h/mês', trend: 'up' },
        { label: 'Tarefas', value: '15', trend: 'stable' }
      ],
      actions: [
        { label: 'Ver Tarefas', onClick: () => {} },
        { label: 'Criar Automação', onClick: () => {} }
      ],
      timestamp: new Date(Date.now() - 1000 * 60 * 180)
    }
  ]);

  const [selectedType, setSelectedType] = useState<Insight['type'] | 'all'>('all');
  const [isGenerating, setIsGenerating] = useState(false);

  const generateNewInsights = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
    }, 2000);
  };

  const getInsightIcon = (type: Insight['type']) => {
    switch (type) {
      case 'opportunity':
        return <Lightbulb size={20} className="text-yellow-500" />;
      case 'risk':
        return <AlertTriangle size={20} className="text-red-500" />;
      case 'trend':
        return <TrendingUp size={20} className="text-blue-500" />;
      case 'recommendation':
        return <Target size={20} className="text-purple-500" />;
      case 'achievement':
        return <CheckCircle size={20} className="text-green-500" />;
      default:
        return <Info size={20} className="text-gray-500" />;
    }
  };

  const getImpactColor = (impact: Insight['impact']) => {
    switch (impact) {
      case 'high':
        return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800';
      case 'medium':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800';
      case 'low':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800';
    }
  };

  const getTypeLabel = (type: Insight['type']) => {
    const labels = {
      opportunity: 'Oportunidade',
      risk: 'Risco',
      trend: 'Tendência',
      recommendation: 'Recomendação',
      achievement: 'Conquista'
    };
    return labels[type];
  };

  const getTypeColor = (type: Insight['type']) => {
    switch (type) {
      case 'opportunity':
        return 'from-yellow-500 to-yellow-600';
      case 'risk':
        return 'from-red-500 to-red-600';
      case 'trend':
        return 'from-blue-500 to-blue-600';
      case 'recommendation':
        return 'from-purple-500 to-purple-600';
      case 'achievement':
        return 'from-green-500 to-green-600';
    }
  };

  const filteredInsights = insights.filter(
    insight => selectedType === 'all' || insight.type === selectedType
  );

  const insightTypes: (Insight['type'] | 'all')[] = [
    'all',
    'opportunity',
    'risk',
    'trend',
    'recommendation'
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl">
            <Brain className="text-white" size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center space-x-2">
              <span>Insights com IA</span>
              <Sparkles className="text-yellow-500" size={20} />
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Análises inteligentes e recomendações personalizadas
            </p>
          </div>
        </div>

        <button
          onClick={generateNewInsights}
          disabled={isGenerating}
          className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-lg hover:from-purple-600 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
        >
          <Zap size={18} />
          <span>{isGenerating ? 'Gerando...' : 'Gerar Insights'}</span>
        </button>
      </div>

      <div className="flex items-center space-x-2 overflow-x-auto pb-2">
        {insightTypes.map(type => (
          <button
            key={type}
            onClick={() => setSelectedType(type)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg whitespace-nowrap transition-all ${
              selectedType === type
                ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            {type !== 'all' && getInsightIcon(type as Insight['type'])}
            <span className="font-medium">
              {type === 'all' ? 'Todos' : getTypeLabel(type as Insight['type'])}
            </span>
            {type !== 'all' && (
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                selectedType === type ? 'bg-white/20' : 'bg-gray-200 dark:bg-gray-600'
              }`}>
                {insights.filter(i => i.type === type).length}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="grid gap-4">
        {filteredInsights.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
            <Brain className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400">
              Nenhum insight disponível
            </p>
          </div>
        ) : (
          filteredInsights.map((insight, index) => (
            <div
              key={insight.id}
              className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-200 dark:border-gray-700 p-6 hover:border-purple-300 dark:hover:border-purple-600 transition-all hover:shadow-lg"
              style={{
                animation: `fadeInUp 0.5s ease-out ${index * 0.1}s forwards`,
                opacity: 0
              }}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start space-x-3 flex-1">
                  <div className={`p-3 bg-gradient-to-br ${getTypeColor(insight.type)} rounded-xl shadow-lg`}>
                    {getInsightIcon(insight.type)}
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs font-medium text-gray-700 dark:text-gray-300">
                        {getTypeLabel(insight.type)}
                      </span>
                      <span className={`px-2 py-1 border rounded text-xs font-medium ${getImpactColor(insight.impact)}`}>
                        Impacto: {insight.impact === 'high' ? 'Alto' : insight.impact === 'medium' ? 'Médio' : 'Baixo'}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                      {insight.title}
                    </h3>

                    <p className="text-gray-600 dark:text-gray-300 mb-4">
                      {insight.description}
                    </p>

                    {insight.metrics && (
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        {insight.metrics.map((metric, i) => (
                          <div
                            key={i}
                            className="p-3 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800 rounded-lg"
                          >
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                              {metric.label}
                            </p>
                            <div className="flex items-center space-x-2">
                              <p className="text-lg font-bold text-gray-900 dark:text-white">
                                {metric.value}
                              </p>
                              {metric.trend && (
                                <span className={`${
                                  metric.trend === 'up' ? 'text-green-500' :
                                  metric.trend === 'down' ? 'text-red-500' :
                                  'text-gray-500'
                                }`}>
                                  {metric.trend === 'up' ? <TrendingUp size={16} /> :
                                   metric.trend === 'down' ? <TrendingDown size={16} /> : null}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {insight.actions && (
                      <div className="flex items-center space-x-2">
                        {insight.actions.map((action, i) => (
                          <button
                            key={i}
                            onClick={action.onClick}
                            className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-lg hover:from-purple-600 hover:to-purple-700 transition-all text-sm font-medium shadow-sm hover:shadow-md"
                          >
                            <span>{action.label}</span>
                            <ArrowRight size={14} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end space-y-2">
                  <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                    <Clock size={14} />
                    <span>
                      {insight.timestamp.toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      Confiança:
                    </span>
                    <div className="flex items-center space-x-1">
                      <div className="w-24 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-purple-500 to-purple-600 transition-all duration-500"
                          style={{ width: `${insight.confidence}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-gray-900 dark:text-white">
                        {insight.confidence}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};
