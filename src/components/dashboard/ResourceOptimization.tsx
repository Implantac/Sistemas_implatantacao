import React, { useState } from 'react';
import { Users, TrendingUp, Clock, Target, Zap, BarChart3, AlertTriangle, CheckCircle } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface ResourceAllocation {
  userId: string;
  userName: string;
  role: string;
  currentProjects: string[];
  utilization: number;
  efficiency: number;
  capacity: number;
  skills: string[];
  availability: 'available' | 'busy' | 'overloaded';
}

interface OptimizationSuggestion {
  id: string;
  type: 'reallocation' | 'training' | 'hiring' | 'workload';
  title: string;
  description: string;
  impact: number;
  effort: 'low' | 'medium' | 'high';
  priority: 'low' | 'medium' | 'high';
  affectedResources: string[];
}

export const ResourceOptimization: React.FC = () => {
  const { showInfo, showSuccess } = useToast();
  
  const [resources] = useState<ResourceAllocation[]>([
    {
      userId: '1',
      userName: 'Maria Silva',
      role: 'Gerente de Projeto',
      currentProjects: ['Hospital Santa Maria', 'Indústria ABC'],
      utilization: 95,
      efficiency: 92,
      capacity: 100,
      skills: ['Gestão', 'ERP', 'Liderança'],
      availability: 'overloaded'
    },
    {
      userId: '2',
      userName: 'João Santos',
      role: 'Consultor',
      currentProjects: ['Hospital Santa Maria'],
      utilization: 78,
      efficiency: 88,
      capacity: 100,
      skills: ['Desenvolvimento', 'Migração', 'SQL'],
      availability: 'busy'
    },
    {
      userId: '3',
      userName: 'Ana Costa',
      role: 'Consultora',
      currentProjects: ['Hospital Santa Maria'],
      utilization: 65,
      efficiency: 94,
      capacity: 100,
      skills: ['Treinamento', 'UX', 'Documentação'],
      availability: 'available'
    }
  ]);

  const [suggestions] = useState<OptimizationSuggestion[]>([
    {
      id: '1',
      type: 'reallocation',
      title: 'Realocar Ana Costa para Projeto ABC',
      description: 'Ana tem capacidade disponível e skills compatíveis com as necessidades do projeto ABC',
      impact: 85,
      effort: 'low',
      priority: 'high',
      affectedResources: ['Ana Costa', 'Projeto ABC']
    },
    {
      id: '2',
      type: 'workload',
      title: 'Reduzir Carga de Maria Silva',
      description: 'Maria está sobrecarregada (95% utilização). Recomenda-se redistribuir algumas responsabilidades',
      impact: 78,
      effort: 'medium',
      priority: 'high',
      affectedResources: ['Maria Silva']
    },
    {
      id: '3',
      type: 'training',
      title: 'Treinamento em Migração de Dados',
      description: 'Capacitar mais membros da equipe em migração para reduzir dependência de João',
      impact: 65,
      effort: 'high',
      priority: 'medium',
      affectedResources: ['Ana Costa', 'Equipe']
    }
  ]);

  const getAvailabilityColor = (availability: ResourceAllocation['availability']) => {
    switch (availability) {
      case 'available':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'busy':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'overloaded':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getAvailabilityLabel = (availability: ResourceAllocation['availability']) => {
    switch (availability) {
      case 'available':
        return 'Disponível';
      case 'busy':
        return 'Ocupado';
      case 'overloaded':
        return 'Sobrecarregado';
      default:
        return 'Desconhecido';
    }
  };

  const getEffortColor = (effort: OptimizationSuggestion['effort']) => {
    switch (effort) {
      case 'low':
        return 'bg-green-100 text-green-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'high':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: OptimizationSuggestion['priority']) => {
    switch (priority) {
      case 'high':
        return 'bg-red-500';
      case 'medium':
        return 'bg-yellow-500';
      default:
        return 'bg-green-500';
    }
  };

  const handleImplementSuggestion = (suggestion: OptimizationSuggestion) => {
    showSuccess('Otimização', `Implementando: ${suggestion.title}`);
  };

  const averageUtilization = resources.reduce((sum, r) => sum + r.utilization, 0) / resources.length;
  const averageEfficiency = resources.reduce((sum, r) => sum + r.efficiency, 0) / resources.length;
  const overloadedCount = resources.filter(r => r.availability === 'overloaded').length;

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-3 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl shadow-lg">
          <Users className="h-6 w-6 text-white" />
        </div>
        <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          Otimização de Recursos
        </h3>
      </div>

      {/* Resource Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-xl border border-blue-200 dark:border-blue-700">
          <div className="flex items-center space-x-3">
            <BarChart3 size={24} className="text-blue-600" />
            <div>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{Math.round(averageUtilization)}%</div>
              <div className="text-sm text-blue-700 dark:text-blue-300">Utilização Média</div>
            </div>
          </div>
        </div>

        <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-xl border border-green-200 dark:border-green-700">
          <div className="flex items-center space-x-3">
            <Target size={24} className="text-green-600" />
            <div>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">{Math.round(averageEfficiency)}%</div>
              <div className="text-sm text-green-700 dark:text-green-300">Eficiência Média</div>
            </div>
          </div>
        </div>

        <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-xl border border-red-200 dark:border-red-700">
          <div className="flex items-center space-x-3">
            <AlertTriangle size={24} className="text-red-600" />
            <div>
              <div className="text-2xl font-bold text-red-900 dark:text-red-100">{overloadedCount}</div>
              <div className="text-sm text-red-700 dark:text-red-300">Sobrecarregados</div>
            </div>
          </div>
        </div>
      </div>

      {/* Resource Allocation */}
      <div className="mb-8">
        <h4 className="text-lg font-semibold text-primary dark:text-white mb-4">Alocação de Recursos</h4>
        <div className="space-y-4">
          {resources.map((resource) => (
            <div key={resource.userId} className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-accent to-accent-dark rounded-full flex items-center justify-center">
                    <span className="text-white font-bold">
                      {resource.userName.split(' ').map(n => n[0]).join('')}
                    </span>
                  </div>
                  <div>
                    <h5 className="font-semibold text-primary dark:text-white">{resource.userName}</h5>
                    <p className="text-sm text-gray-600 dark:text-gray-300">{resource.role}</p>
                  </div>
                </div>
                
                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getAvailabilityColor(resource.availability)}`}>
                  {getAvailabilityLabel(resource.availability)}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">Utilização</div>
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 bg-gray-200 dark:bg-gray-600 rounded-full h-3">
                      <div 
                        className={`h-3 rounded-full transition-all duration-300 ${
                          resource.utilization > 90 ? 'bg-red-500' : 
                          resource.utilization > 75 ? 'bg-yellow-500' : 'bg-green-500'
                        }`}
                        style={{ width: `${resource.utilization}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold text-primary dark:text-white">{resource.utilization}%</span>
                  </div>
                </div>

                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">Eficiência</div>
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 bg-gray-200 dark:bg-gray-600 rounded-full h-3">
                      <div 
                        className="bg-blue-500 h-3 rounded-full transition-all duration-300"
                        style={{ width: `${resource.efficiency}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold text-primary dark:text-white">{resource.efficiency}%</span>
                  </div>
                </div>

                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">Projetos Ativos</div>
                  <div className="text-sm font-bold text-primary dark:text-white">{resource.currentProjects.length}</div>
                </div>
              </div>

              <div className="mt-4">
                <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">Competências:</div>
                <div className="flex flex-wrap gap-2">
                  {resource.skills.map((skill) => (
                    <span key={skill} className="bg-accent-light text-accent-dark px-2 py-1 rounded-full text-xs font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Optimization Suggestions */}
      <div>
        <h4 className="text-lg font-semibold text-primary dark:text-white mb-4">Sugestões de Otimização</h4>
        <div className="space-y-4">
          {suggestions.map((suggestion) => (
            <div key={suggestion.id} className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50 hover:shadow-lg transition-all duration-300">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <Zap size={20} className="text-orange-500" />
                    <h5 className="font-semibold text-primary dark:text-white">{suggestion.title}</h5>
                    <div className={`w-3 h-3 rounded-full ${getPriorityColor(suggestion.priority)}`} />
                  </div>
                  
                  <p className="text-gray-600 dark:text-gray-300 mb-4">{suggestion.description}</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600 dark:text-gray-300">Impacto Esperado:</span>
                      <div className="flex items-center space-x-2 mt-1">
                        <div className="w-16 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                          <div 
                            className="bg-green-500 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${suggestion.impact}%` }}
                          />
                        </div>
                        <span className="font-bold text-green-600">{suggestion.impact}%</span>
                      </div>
                    </div>
                    
                    <div>
                      <span className="text-gray-600 dark:text-gray-300">Esforço:</span>
                      <div className="mt-1">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getEffortColor(suggestion.effort)}`}>
                          {suggestion.effort === 'low' ? 'Baixo' : suggestion.effort === 'medium' ? 'Médio' : 'Alto'}
                        </span>
                      </div>
                    </div>
                    
                    <div>
                      <span className="text-gray-600 dark:text-gray-300">Recursos Afetados:</span>
                      <div className="mt-1 text-primary dark:text-white font-medium">
                        {suggestion.affectedResources.length}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleImplementSuggestion(suggestion)}
                  className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition-colors flex items-center space-x-2"
                >
                  <CheckCircle size={16} />
                  <span>Implementar</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};