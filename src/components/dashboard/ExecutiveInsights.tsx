import React, { useState } from 'react';
import { Crown, TrendingUp, Target, Award, Users, DollarSign, BarChart3, Zap, Globe, Shield } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface ExecutiveInsight {
  id: string;
  category: 'strategic' | 'operational' | 'financial' | 'market';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  confidence: number;
  recommendation: string;
  kpis: Array<{
    name: string;
    current: number;
    target: number;
    unit: string;
  }>;
  timeframe: string;
  priority: number;
}

export const ExecutiveInsights: React.FC = () => {
  const { showInfo } = useToast();
  const [selectedCategory, setSelectedCategory] = useState('all');
  
  const insights: ExecutiveInsight[] = [
    {
      id: '1',
      category: 'strategic',
      title: 'Oportunidade de Expansão Internacional',
      description: 'Análise de mercado indica forte potencial para expansão na América Latina com ROI projetado de 180%',
      impact: 'high',
      confidence: 87,
      recommendation: 'Iniciar estudos de viabilidade para México e Argentina no Q2 2024',
      timeframe: '12-18 meses',
      priority: 9,
      kpis: [
        { name: 'Market Size', current: 2.3, target: 5.0, unit: 'B USD' },
        { name: 'Competition Level', current: 3, target: 2, unit: 'players' },
        { name: 'ROI Esperado', current: 0, target: 180, unit: '%' }
      ]
    },
    {
      id: '2',
      category: 'operational',
      title: 'Otimização com IA e Machine Learning',
      description: 'Implementação de IA pode reduzir tempo de implantação em 35% e aumentar satisfação do cliente',
      impact: 'high',
      confidence: 92,
      recommendation: 'Investir em automação de processos repetitivos e análise preditiva',
      timeframe: '6-9 meses',
      priority: 8,
      kpis: [
        { name: 'Tempo Implantação', current: 4.2, target: 2.7, unit: 'meses' },
        { name: 'Eficiência Operacional', current: 78, target: 95, unit: '%' },
        { name: 'Satisfação Cliente', current: 4.2, target: 4.8, unit: '/5' }
      ]
    },
    {
      id: '3',
      category: 'financial',
      title: 'Modelo de Pricing Otimizado',
      description: 'Análise sugere implementação de pricing dinâmico baseado em valor entregue para maximizar receita',
      impact: 'medium',
      confidence: 78,
      recommendation: 'Implementar pricing baseado em valor e resultados alcançados',
      timeframe: '3-6 meses',
      priority: 7,
      kpis: [
        { name: 'Revenue Growth', current: 23, target: 35, unit: '%' },
        { name: 'Margem Líquida', current: 28, target: 35, unit: '%' },
        { name: 'LTV/CAC Ratio', current: 3.2, target: 4.5, unit: 'x' }
      ]
    },
    {
      id: '4',
      category: 'market',
      title: 'Liderança em Segmento Hospitalar',
      description: 'Oportunidade de se tornar líder no segmento de hospitais de médio porte com solução especializada',
      impact: 'high',
      confidence: 85,
      recommendation: 'Desenvolver solução específica para hospitais de médio porte',
      timeframe: '9-12 meses',
      priority: 8,
      kpis: [
        { name: 'Market Share Hospitalar', current: 12.8, target: 35.0, unit: '%' },
        { name: 'Brand Recognition', current: 34, target: 70, unit: '%' },
        { name: 'Customer Retention', current: 94, target: 98, unit: '%' }
      ]
    }
  ];

  const getCategoryIcon = (category: ExecutiveInsight['category']) => {
    switch (category) {
      case 'strategic':
        return <Target size={24} className="text-purple-600" />;
      case 'operational':
        return <Zap size={24} className="text-blue-600" />;
      case 'financial':
        return <DollarSign size={24} className="text-green-600" />;
      case 'market':
        return <Globe size={24} className="text-orange-600" />;
      default:
        return <BarChart3 size={24} className="text-gray-600" />;
    }
  };

  const getCategoryColor = (category: ExecutiveInsight['category']) => {
    switch (category) {
      case 'strategic':
        return 'from-purple-500 to-purple-600';
      case 'operational':
        return 'from-blue-500 to-blue-600';
      case 'financial':
        return 'from-green-500 to-green-600';
      case 'market':
        return 'from-orange-500 to-orange-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const getImpactColor = (impact: ExecutiveInsight['impact']) => {
    switch (impact) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-700';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-700';
      default:
        return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-700';
    }
  };

  const filteredInsights = selectedCategory === 'all' 
    ? insights.sort((a, b) => b.priority - a.priority)
    : insights.filter(insight => insight.category === selectedCategory).sort((a, b) => b.priority - a.priority);

  const handleImplementInsight = (insight: ExecutiveInsight) => {
    showInfo('Implementação', `Iniciando implementação: ${insight.title}`);
  };

  return (
    <div className="space-y-8">
      {/* Category Filter */}
      <div className="flex items-center space-x-4">
        <span className="text-lg font-semibold text-primary dark:text-white">Categoria:</span>
        <div className="flex items-center space-x-2">
          {['all', 'strategic', 'operational', 'financial', 'market'].map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-xl transition-all duration-300 ${
                selectedCategory === category
                  ? 'bg-accent text-white shadow-lg'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {category === 'all' ? 'Todos' :
               category === 'strategic' ? 'Estratégico' :
               category === 'operational' ? 'Operacional' :
               category === 'financial' ? 'Financeiro' : 'Mercado'}
            </button>
          ))}
        </div>
      </div>

      {/* Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {filteredInsights.map((insight) => (
          <div key={insight.id} className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm p-8 rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-start space-x-4">
                <div className={`p-3 bg-gradient-to-br ${getCategoryColor(insight.category)} rounded-xl shadow-lg`}>
                  {getCategoryIcon(insight.category)}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-primary dark:text-white mb-2">{insight.title}</h3>
                  <div className="flex items-center space-x-3">
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold border ${getImpactColor(insight.impact)}`}>
                      {insight.impact === 'high' ? 'Alto Impacto' : insight.impact === 'medium' ? 'Médio Impacto' : 'Baixo Impacto'}
                    </span>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-600 dark:text-gray-300">Confiança:</span>
                      <span className="font-bold text-accent">{insight.confidence}%</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-600 dark:text-gray-300">Prazo:</span>
                      <span className="font-bold text-primary dark:text-white">{insight.timeframe}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-gray-600 dark:text-gray-300 mb-6 text-lg leading-relaxed">{insight.description}</p>

            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-200 dark:border-blue-700 mb-6">
              <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">💡 Recomendação Estratégica:</h4>
              <p className="text-blue-800 dark:text-blue-200 font-medium">{insight.recommendation}</p>
            </div>

            <div>
              <h4 className="font-semibold text-primary dark:text-white mb-4">📊 KPIs de Impacto:</h4>
              <div className="space-y-3">
                {insight.kpis.map((kpi, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-300 font-medium">{kpi.name}:</span>
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-primary dark:text-white font-bold">
                        {kpi.current} {kpi.unit}
                      </span>
                      <span className="text-xs text-gray-500">→</span>
                      <span className="text-sm text-accent font-bold">
                        {kpi.target} {kpi.unit}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => handleImplementInsight(insight)}
                className={`w-full bg-gradient-to-r ${getCategoryColor(insight.category)} text-white py-3 px-6 rounded-xl hover:shadow-xl transition-all duration-300 font-semibold transform hover:scale-105`}
              >
                🚀 Implementar Estratégia
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};