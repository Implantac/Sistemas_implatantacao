import React, { useState } from 'react';
import { Compass, Target, TrendingUp, Calendar, Users, DollarSign, Award, Zap } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { formatCurrency } from '../../utils/formatters';

interface StrategicInitiative {
  id: string;
  title: string;
  description: string;
  category: 'growth' | 'efficiency' | 'innovation' | 'quality';
  priority: 'high' | 'medium' | 'low';
  status: 'planning' | 'in_progress' | 'completed' | 'on_hold';
  progress: number;
  budget: number;
  spent: number;
  startDate: string;
  endDate: string;
  owner: string;
  kpis: string[];
  milestones: Array<{
    title: string;
    date: string;
    completed: boolean;
  }>;
}

export const StrategicPlanning: React.FC = () => {
  const { showInfo } = useToast();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [timeHorizon, setTimeHorizon] = useState('2024');

  const [initiatives] = useState<StrategicInitiative[]>([
    {
      id: '1',
      title: 'Transformação Digital Completa',
      description: 'Modernização de todos os processos com tecnologias emergentes',
      category: 'innovation',
      priority: 'high',
      status: 'in_progress',
      progress: 65,
      budget: 2500000,
      spent: 1625000,
      startDate: '2024-01-01',
      endDate: '2024-12-31',
      owner: 'Maria Silva',
      kpis: ['Automação 80%', 'Redução Custos 25%', 'Satisfação +15%'],
      milestones: [
        { title: 'Análise de Processos', date: '2024-03-01', completed: true },
        { title: 'Implementação IA', date: '2024-06-01', completed: false },
        { title: 'Treinamento Equipe', date: '2024-09-01', completed: false },
        { title: 'Go-Live Completo', date: '2024-12-01', completed: false }
      ]
    },
    {
      id: '2',
      title: 'Expansão Internacional',
      description: 'Entrada em mercados internacionais da América Latina',
      category: 'growth',
      priority: 'high',
      status: 'planning',
      progress: 25,
      budget: 1800000,
      spent: 450000,
      startDate: '2024-04-01',
      endDate: '2025-03-31',
      owner: 'João Santos',
      kpis: ['3 Novos Países', 'Revenue +40%', '50 Novos Clientes'],
      milestones: [
        { title: 'Pesquisa de Mercado', date: '2024-05-01', completed: false },
        { title: 'Parcerias Locais', date: '2024-08-01', completed: false },
        { title: 'Lançamento Piloto', date: '2024-11-01', completed: false },
        { title: 'Expansão Completa', date: '2025-02-01', completed: false }
      ]
    },
    {
      id: '3',
      title: 'Excelência Operacional',
      description: 'Otimização de processos para máxima eficiência',
      category: 'efficiency',
      priority: 'medium',
      status: 'in_progress',
      progress: 78,
      budget: 800000,
      spent: 624000,
      startDate: '2024-02-01',
      endDate: '2024-08-31',
      owner: 'Ana Costa',
      kpis: ['Eficiência +30%', 'Tempo Impl. -20%', 'Custos -15%'],
      milestones: [
        { title: 'Mapeamento Processos', date: '2024-03-01', completed: true },
        { title: 'Automação Workflows', date: '2024-05-01', completed: true },
        { title: 'Treinamento Lean', date: '2024-07-01', completed: false },
        { title: 'Certificação ISO', date: '2024-08-01', completed: false }
      ]
    }
  ]);

  const getCategoryIcon = (category: StrategicInitiative['category']) => {
    switch (category) {
      case 'growth':
        return <TrendingUp size={20} className="text-green-600" />;
      case 'efficiency':
        return <Zap size={20} className="text-blue-600" />;
      case 'innovation':
        return <Target size={20} className="text-purple-600" />;
      case 'quality':
        return <Award size={20} className="text-orange-600" />;
      default:
        return <Compass size={20} className="text-gray-600" />;
    }
  };

  const getCategoryColor = (category: StrategicInitiative['category']) => {
    switch (category) {
      case 'growth':
        return 'from-green-500 to-emerald-600';
      case 'efficiency':
        return 'from-blue-500 to-cyan-600';
      case 'innovation':
        return 'from-purple-500 to-violet-600';
      case 'quality':
        return 'from-orange-500 to-amber-600';
      default:
        return 'from-gray-500 to-slate-600';
    }
  };

  const getStatusColor = (status: StrategicInitiative['status']) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'planning':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'on_hold':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPriorityColor = (priority: StrategicInitiative['priority']) => {
    switch (priority) {
      case 'high':
        return 'bg-red-500';
      case 'medium':
        return 'bg-yellow-500';
      default:
        return 'bg-green-500';
    }
  };

  const filteredInitiatives = selectedCategory === 'all' 
    ? initiatives 
    : initiatives.filter(init => init.category === selectedCategory);

  const totalBudget = initiatives.reduce((sum, init) => sum + init.budget, 0);
  const totalSpent = initiatives.reduce((sum, init) => sum + init.spent, 0);
  const averageProgress = initiatives.reduce((sum, init) => sum + init.progress, 0) / initiatives.length;

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg">
            <Compass className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Planejamento Estratégico
          </h3>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="all">Todas as Categorias</option>
            <option value="growth">Crescimento</option>
            <option value="efficiency">Eficiência</option>
            <option value="innovation">Inovação</option>
            <option value="quality">Qualidade</option>
          </select>
          
          <select
            value={timeHorizon}
            onChange={(e) => setTimeHorizon(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="2024">2024</option>
            <option value="2025">2025</option>
            <option value="2026">2026</option>
          </select>
        </div>
      </div>

      {/* Strategic Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-6 rounded-xl border border-blue-200/50 dark:border-blue-700/50">
          <div className="text-center">
            <DollarSign size={32} className="text-blue-600 mx-auto mb-3" />
            <div className="text-3xl font-bold text-blue-900 dark:text-blue-100 mb-2">
              {formatCurrency(totalBudget)}
            </div>
            <div className="text-sm text-blue-700 dark:text-blue-300 font-medium">Investimento Total</div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-6 rounded-xl border border-green-200/50 dark:border-green-700/50">
          <div className="text-center">
            <Target size={32} className="text-green-600 mx-auto mb-3" />
            <div className="text-3xl font-bold text-green-900 dark:text-green-100 mb-2">
              {Math.round(averageProgress)}%
            </div>
            <div className="text-sm text-green-700 dark:text-green-300 font-medium">Progresso Médio</div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 p-6 rounded-xl border border-purple-200/50 dark:border-purple-700/50">
          <div className="text-center">
            <Calendar size={32} className="text-purple-600 mx-auto mb-3" />
            <div className="text-3xl font-bold text-purple-900 dark:text-purple-100 mb-2">
              {initiatives.length}
            </div>
            <div className="text-sm text-purple-700 dark:text-purple-300 font-medium">Iniciativas Ativas</div>
          </div>
        </div>
      </div>

      {/* Strategic Initiatives */}
      <div className="space-y-6">
        {filteredInitiatives.map((initiative) => (
          <div key={initiative.id} className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50 hover:shadow-lg transition-all duration-300">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start space-x-4">
                <div className={`p-3 bg-gradient-to-br ${getCategoryColor(initiative.category)} rounded-xl shadow-lg`}>
                  {getCategoryIcon(initiative.category)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h4 className="text-xl font-bold text-primary dark:text-white">{initiative.title}</h4>
                    <div className={`w-3 h-3 rounded-full ${getPriorityColor(initiative.priority)}`} />
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(initiative.status)}`}>
                      {initiative.status === 'in_progress' ? 'Em Andamento' : 
                       initiative.status === 'completed' ? 'Concluído' :
                       initiative.status === 'planning' ? 'Planejamento' : 'Pausado'}
                    </span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-300 mb-4 font-medium">{initiative.description}</p>
                </div>
              </div>
            </div>

            {/* Progress and Budget */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <div className="flex justify-between text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  <span>Progresso Geral</span>
                  <span className="text-accent">{initiative.progress}%</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3 shadow-inner">
                  <div
                    className="bg-gradient-to-r from-accent to-accent-dark h-3 rounded-full shadow-lg transition-all duration-500"
                    style={{ width: `${initiative.progress}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  <span>Utilização Orçamento</span>
                  <span className="text-accent">{Math.round((initiative.spent / initiative.budget) * 100)}%</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3 shadow-inner">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full shadow-lg transition-all duration-500"
                    style={{ width: `${(initiative.spent / initiative.budget) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* KPIs */}
            <div className="mb-6">
              <h5 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 uppercase tracking-wider">KPIs Estratégicos</h5>
              <div className="flex flex-wrap gap-2">
                {initiative.kpis.map((kpi, index) => (
                  <span key={index} className="bg-accent-light text-accent-dark px-3 py-1 rounded-full text-sm font-medium">
                    {kpi}
                  </span>
                ))}
              </div>
            </div>

            {/* Milestones */}
            <div>
              <h5 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 uppercase tracking-wider">Marcos Principais</h5>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {initiative.milestones.map((milestone, index) => (
                  <div key={index} className={`p-3 rounded-lg border ${
                    milestone.completed 
                      ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-700' 
                      : 'bg-gray-50 border-gray-200 dark:bg-gray-700 dark:border-gray-600'
                  }`}>
                    <div className="flex items-center space-x-2 mb-1">
                      <div className={`w-2 h-2 rounded-full ${milestone.completed ? 'bg-green-500' : 'bg-gray-400'}`} />
                      <span className="text-sm font-medium text-primary dark:text-white">{milestone.title}</span>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(milestone.date).toLocaleDateString('pt-BR')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
