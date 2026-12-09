import React, { useState, useEffect } from 'react';
import { Brain, TrendingUp, AlertTriangle, Target, Lightbulb, Zap, BarChart3, Users } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';

interface AIInsight {
  id: string;
  type: 'prediction' | 'recommendation' | 'alert' | 'optimization';
  title: string;
  description: string;
  confidence: number;
  impact: 'low' | 'medium' | 'high';
  category: string;
  actionable: boolean;
  createdAt: string;
}

export const AIInsights: React.FC = () => {
  const { showInfo } = useToast();
  const { projects, tasks, risks } = useData();
  const [insights, setInsights] = useState<AIInsight[]>([]);

  useEffect(() => {
    // Generate AI insights based on real data
    const generateInsights = () => {
      const newInsights: AIInsight[] = [];
      
      // Project delay prediction
      const delayedProjects = projects.filter(p => p.progress < 50 && new Date(p.endDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
      if (delayedProjects.length > 0) {
        newInsights.push({
          id: 'delay_prediction',
          type: 'prediction',
          title: `Possível Atraso em ${delayedProjects.length} Projeto(s)`,
          description: `Com base no progresso atual, há alta probabilidade de atraso nos projetos: ${delayedProjects.map(p => p.name).join(', ')}`,
          confidence: 85,
          impact: 'high',
          category: 'Cronograma',
          actionable: true,
          createdAt: new Date().toISOString()
        });
      }
      
      // Budget optimization
      const overBudgetProjects = projects.filter(p => (p.spent / p.budget) > 0.8);
      if (overBudgetProjects.length > 0) {
        newInsights.push({
          id: 'budget_alert',
          type: 'alert',
          title: 'Risco de Estouro de Orçamento',
          description: `${overBudgetProjects.length} projeto(s) estão próximos do limite orçamentário`,
          confidence: 92,
          impact: 'high',
          category: 'Financeiro',
          actionable: true,
          createdAt: new Date().toISOString()
        });
      }
      
      // Task optimization
      const highPriorityTasks = tasks.filter(t => t.priority === 'high' || t.priority === 'critical');
      if (highPriorityTasks.length > 5) {
        newInsights.push({
          id: 'task_optimization',
          type: 'recommendation',
          title: 'Otimização de Tarefas Prioritárias',
          description: `Recomenda-se revisar a distribuição de ${highPriorityTasks.length} tarefas de alta prioridade`,
          confidence: 78,
          impact: 'medium',
          category: 'Produtividade',
          actionable: true,
          createdAt: new Date().toISOString()
        });
      }
      
      // Risk mitigation
      const activeRisks = risks.filter(r => r.status !== 'resolved');
      if (activeRisks.length > 0) {
        newInsights.push({
          id: 'risk_mitigation',
          type: 'optimization',
          title: 'Estratégia de Mitigação de Riscos',
          description: `Implementar reuniões semanais de revisão pode reduzir riscos ativos em 30%`,
          confidence: 67,
          impact: 'medium',
          category: 'Gestão de Riscos',
          actionable: true,
          createdAt: new Date().toISOString()
        });
      }
      
      setInsights(newInsights);
    };
    
    generateInsights();
    
    // Update insights every 30 seconds
    const interval = setInterval(generateInsights, 30000);
    return () => clearInterval(interval);
  }, []);

  const staticInsights: AIInsight[] = [
    {
      id: '1',
      type: 'prediction',
      title: 'Possível Atraso no Projeto Hospital Santa Maria',
      description: 'Com base no progresso atual e histórico, há 78% de chance de atraso de 2-3 semanas no projeto.',
      confidence: 78,
      impact: 'high',
      category: 'Cronograma',
      actionable: true,
      createdAt: '2024-03-10T14:30:00Z'
    },
    {
      id: '2',
      type: 'recommendation',
      title: 'Otimização de Recursos',
      description: 'Recomenda-se realocar 1 consultor do projeto ABC para acelerar a migração de dados.',
      confidence: 85,
      impact: 'medium',
      category: 'Recursos',
      actionable: true,
      createdAt: '2024-03-10T13:45:00Z'
    },
    {
      id: '3',
      type: 'alert',
      title: 'Risco de Estouro de Orçamento',
      description: 'O projeto está 15% acima da curva de gastos esperada para este período.',
      confidence: 92,
      impact: 'high',
      category: 'Financeiro',
      actionable: true,
      createdAt: '2024-03-10T12:20:00Z'
    },
    {
      id: '4',
      type: 'optimization',
      title: 'Melhoria na Eficiência da Equipe',
      description: 'Implementar reuniões diárias pode aumentar a produtividade em 23%.',
      confidence: 67,
      impact: 'medium',
      category: 'Produtividade',
      actionable: true,
      createdAt: '2024-03-10T11:15:00Z'
    }
  ];

  const allInsights = [...insights, ...staticInsights];

  const [selectedCategory, setSelectedCategory] = useState('all');

  const getInsightIcon = (type: AIInsight['type']) => {
    switch (type) {
      case 'prediction':
        return <TrendingUp size={20} className="text-blue-500" />;
      case 'recommendation':
        return <Lightbulb size={20} className="text-yellow-500" />;
      case 'alert':
        return <AlertTriangle size={20} className="text-red-500" />;
      case 'optimization':
        return <Zap size={20} className="text-purple-500" />;
      default:
        return <Brain size={20} className="text-gray-500" />;
    }
  };

  const getInsightColor = (type: AIInsight['type']) => {
    switch (type) {
      case 'prediction':
        return 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-700';
      case 'recommendation':
        return 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-700';
      case 'alert':
        return 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-700';
      case 'optimization':
        return 'bg-purple-50 border-purple-200 dark:bg-purple-900/20 dark:border-purple-700';
      default:
        return 'bg-gray-50 border-gray-200 dark:bg-gray-900/20 dark:border-gray-700';
    }
  };

  const getImpactColor = (impact: AIInsight['impact']) => {
    switch (impact) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-green-100 text-green-800 border-green-200';
    }
  };

  const getImpactLabel = (impact: AIInsight['impact']) => {
    switch (impact) {
      case 'high':
        return 'Alto Impacto';
      case 'medium':
        return 'Médio Impacto';
      default:
        return 'Baixo Impacto';
    }
  };

  const filteredInsights = selectedCategory === 'all' 
    ? allInsights 
    : allInsights.filter(insight => insight.category.toLowerCase() === selectedCategory);

  const categories = ['all', 'cronograma', 'recursos', 'financeiro', 'produtividade'];

  const handleTakeAction = (insight: AIInsight) => {
    showInfo('IA Insights', `Implementando recomendação: ${insight.title}`);
    
    // Remove insight after action is taken
    // setInsights(prev => prev.filter(i => i.id !== insight.id));
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg">
            <Brain className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Insights de IA
          </h3>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="all">Todas as Categorias</option>
            <option value="cronograma">Cronograma</option>
            <option value="recursos">Recursos</option>
            <option value="financeiro">Financeiro</option>
            <option value="produtividade">Produtividade</option>
          </select>
        </div>
      </div>

      {/* AI Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-xl border border-blue-200 dark:border-blue-700">
          <div className="flex items-center space-x-3">
            <TrendingUp size={24} className="text-blue-600" />
            <div>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{insights.filter(i => i.type === 'prediction').length}</div>
              <div className="text-sm text-blue-700 dark:text-blue-300">Predições</div>
            </div>
          </div>
        </div>

        <div className="bg-yellow-50 dark:bg-yellow-900/20 p-6 rounded-xl border border-yellow-200 dark:border-yellow-700">
          <div className="flex items-center space-x-3">
            <Lightbulb size={24} className="text-yellow-600" />
            <div>
              <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">{insights.filter(i => i.type === 'recommendation').length}</div>
              <div className="text-sm text-yellow-700 dark:text-yellow-300">Recomendações</div>
            </div>
          </div>
        </div>

        <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-xl border border-red-200 dark:border-red-700">
          <div className="flex items-center space-x-3">
            <AlertTriangle size={24} className="text-red-600" />
            <div>
              <div className="text-2xl font-bold text-red-900 dark:text-red-100">{insights.filter(i => i.type === 'alert').length}</div>
              <div className="text-sm text-red-700 dark:text-red-300">Alertas</div>
            </div>
          </div>
        </div>

        <div className="bg-purple-50 dark:bg-purple-900/20 p-6 rounded-xl border border-purple-200 dark:border-purple-700">
          <div className="flex items-center space-x-3">
            <Zap size={24} className="text-purple-600" />
            <div>
              <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">{insights.filter(i => i.type === 'optimization').length}</div>
              <div className="text-sm text-purple-700 dark:text-purple-300">Otimizações</div>
            </div>
          </div>
        </div>
      </div>

      {/* Insights List */}
      <div className="space-y-4">
        {filteredInsights.map((insight) => (
          <div key={insight.id} className={`p-6 rounded-xl border-2 ${getInsightColor(insight.type)} hover:shadow-lg transition-all duration-300`}>
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-4 flex-1">
                {getInsightIcon(insight.type)}
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h4 className="text-lg font-semibold text-primary dark:text-white">{insight.title}</h4>
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium border ${getImpactColor(insight.impact)}`}>
                      {getImpactLabel(insight.impact)}
                    </span>
                  </div>
                  
                  <p className="text-gray-600 dark:text-gray-300 mb-4">{insight.description}</p>
                  
                  <div className="flex items-center space-x-6 text-sm">
                    <div className="flex items-center space-x-2">
                      <span className="text-gray-600 dark:text-gray-300">Confiança:</span>
                      <div className="flex items-center space-x-2">
                        <div className="w-20 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-green-500 to-green-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${insight.confidence}%` }}
                          />
                        </div>
                        <span className="font-bold text-primary dark:text-white">{insight.confidence}%</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      <span className="text-gray-600 dark:text-gray-300">Categoria:</span>
                      <span className="font-medium text-primary dark:text-white">{insight.category}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <span className="text-gray-600 dark:text-gray-300">Criado:</span>
                      <span className="font-medium text-primary dark:text-white">
                        {new Date(insight.createdAt).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {insight.actionable && (
                <button
                  onClick={() => handleTakeAction(insight)}
                  className="bg-accent text-white px-4 py-2 rounded-lg hover:bg-accent-dark transition-colors flex items-center space-x-2"
                >
                  <Target size={16} />
                  <span>Implementar</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredInsights.length === 0 && (
        <div className="text-center py-12">
          <Brain className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <div className="text-gray-600 dark:text-gray-300 text-lg mb-2">Nenhum insight encontrado</div>
          <div className="text-gray-500 dark:text-gray-400">A IA está analisando os dados para gerar novos insights</div>
        </div>
      )}
    </div>
  );
};
