import React, { useState, useEffect } from 'react';
import { Search, X, Users, Building2, FileText, CheckSquare, AlertTriangle, Command } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useDebounce } from '../../hooks/useDebounce';
import { VirtualizedList } from './VirtualizedList';

interface SearchResult {
  id: string;
  type: 'project' | 'task' | 'company' | 'user' | 'risk' | 'document';
  title: string;
  description: string;
  metadata: Record<string, unknown>;
  relevance: number;
  category: string;
}

interface AdvancedSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onResultClick: (result: SearchResult) => void;
}

export const AdvancedSearch: React.FC<AdvancedSearchProps> = ({ isOpen, onClose, onResultClick }) => {
  const { projects, tasks, companies, users, risks } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<string[]>(['all']);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  useEffect(() => {
    const performSearch = async () => {
      setIsSearching(true);

      await new Promise(resolve => setTimeout(resolve, 200));

      const searchResults: SearchResult[] = [];
      const term = debouncedSearchTerm.toLowerCase();

      if (selectedTypes.includes('all') || selectedTypes.includes('project')) {
        projects.forEach(project => {
          if (project.name.toLowerCase().includes(term)) {
            searchResults.push({
              id: project.id,
              type: 'project',
              title: project.name,
              description: project.description || '',
              metadata: { status: project.status, progress: project.progress },
              relevance: 1.0,
              category: 'projects'
            });
          }
        });
      }

      if (selectedTypes.includes('all') || selectedTypes.includes('task')) {
        tasks.forEach(task => {
          if (task.title.toLowerCase().includes(term)) {
            searchResults.push({
              id: task.id,
              type: 'task',
              title: task.title,
              description: task.description || '',
              metadata: { status: task.status, priority: task.priority },
              relevance: 0.9,
              category: 'tasks'
            });
          }
        });
      }

      if (selectedTypes.includes('all') || selectedTypes.includes('company')) {
        companies.forEach(company => {
          if (company.name.toLowerCase().includes(term)) {
            searchResults.push({
              id: company.id,
              type: 'company',
              title: company.name,
              description: company.fantasyName || '',
              metadata: { cnpj: company.cnpj },
              relevance: 0.8,
              category: 'companies'
            });
          }
        });
      }

      if (selectedTypes.includes('all') || selectedTypes.includes('user')) {
        users.forEach(user => {
          if (user.name.toLowerCase().includes(term)) {
            searchResults.push({
              id: user.id,
              type: 'user',
              title: user.name,
              description: user.email || '',
              metadata: { role: user.role },
              relevance: 0.7,
              category: 'users'
            });
          }
        });
      }

      if (selectedTypes.includes('all') || selectedTypes.includes('risk')) {
        risks.forEach(risk => {
          if (risk.title.toLowerCase().includes(term)) {
            searchResults.push({
              id: risk.id,
              type: 'risk',
              title: risk.title,
              description: risk.description || '',
              metadata: { level: risk.level, status: risk.status },
              relevance: 0.6,
              category: 'risks'
            });
          }
        });
      }

      searchResults.sort((a, b) => b.relevance - a.relevance);
      setResults(searchResults);
      setIsSearching(false);

      if (debouncedSearchTerm && !searchHistory.includes(debouncedSearchTerm)) {
        setSearchHistory(prev => [debouncedSearchTerm, ...prev.slice(0, 4)]);
      }
    };

    if (debouncedSearchTerm.length >= 2) {
      performSearch();
    } else {
      setResults([]);
    }
  }, [debouncedSearchTerm, selectedTypes, projects, tasks, companies, users, risks]);

  const getNestedValue = (obj: Record<string, unknown>, path: string): string => {
    return path.split('.').reduce((current: unknown, key: string) => {
      if (current && typeof current === 'object' && key in current) {
        return (current as Record<string, unknown>)[key];
      }
      return undefined;
    }, obj as unknown) as string || '';
  };

  const extractMetadata = (item: Record<string, unknown>, type: SearchResult['type']): Record<string, unknown> => {
    switch (type) {
      case 'project':
        return {
          status: item.status,
          progress: item.progress,
          manager: item.manager?.name,
          budget: item.budget,
          company: companies.find(c => c.id === item.companyId)?.fantasyName
        };
      case 'task':
        return {
          status: item.status,
          priority: item.priority,
          assignee: item.assignee?.name,
          dueDate: item.dueDate,
          progress: item.progress
        };
      case 'company':
        return {
          cnpj: item.cnpj,
          status: item.contractData?.status,
          value: item.contractData?.value,
          city: item.address?.city
        };
      case 'user':
        return {
          role: item.role,
          company: companies.find(c => c.id === item.companyId)?.fantasyName || 'USE Sistemas',
          isActive: item.isActive,
          lastLogin: item.lastLogin
        };
      case 'risk':
        return {
          level: item.level,
          status: item.status,
          probability: item.probability,
          impact: item.impact,
          owner: item.owner?.name
        };
      default:
        return {};
    }
  };

  const calculateRelevance = (term: string, fields: string[]): number => {
    let score = 0;
    
    fields.forEach(field => {
      if (field && field.toLowerCase().includes(term)) {
        if (field.toLowerCase() === term) {
          score += 100;
        } else if (field.toLowerCase().startsWith(term)) {
          score += 75;
        } else if (field.toLowerCase().includes(` ${term}`)) {
          score += 50;
        } else {
          score += 25;
        }
      }
    });
    
    return score;
  };

  const getTypeIcon = (type: SearchResult['type']) => {
    switch (type) {
      case 'project':
        return <FileText size={16} className="text-blue-500" />;
      case 'task':
        return <CheckSquare size={16} className="text-green-500" />;
      case 'company':
        return <Building2 size={16} className="text-purple-500" />;
      case 'user':
        return <Users size={16} className="text-orange-500" />;
      case 'risk':
        return <AlertTriangle size={16} className="text-red-500" />;
      default:
        return <FileText size={16} className="text-gray-500" />;
    }
  };

  const getTypeLabel = (type: SearchResult['type']) => {
    const labels = {
      project: 'Projeto',
      task: 'Tarefa',
      company: 'Empresa',
      user: 'Usuário',
      risk: 'Risco',
      document: 'Documento'
    };
    return labels[type] || 'Item';
  };

  const renderSearchResult = (result: SearchResult) => (
    <div
      className="p-4 border border-gray-200 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-all duration-300 hover:shadow-lg hover:scale-[1.02] mx-4"
      onClick={() => onResultClick(result)}
    >
      <div className="flex items-start space-x-3">
        {getTypeIcon(result.type)}
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-1">
            <h4 className="font-semibold text-primary dark:text-white truncate">{result.title}</h4>
            <span className="bg-gray-100 dark:bg-gray-600 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full text-xs font-medium flex-shrink-0">
              {getTypeLabel(result.type)}
            </span>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-2 line-clamp-2">{result.description}</p>
          
          <div className="flex flex-wrap gap-1">
            {Object.entries(result.metadata).slice(0, 3).map(([key, value]) => (
              <span key={key} className="bg-accent-light text-accent-dark px-2 py-1 rounded-full text-xs">
                {key}: {typeof value === 'string' ? value : JSON.stringify(value)}
              </span>
            ))}
          </div>
        </div>
        
        <div className="text-right flex-shrink-0">
          <div className="text-xs text-gray-500 mb-1">Relevância</div>
          <div className="text-sm font-bold text-accent">{result.relevance}%</div>
        </div>
      </div>
    </div>
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-start justify-center z-50 p-4 pt-20 animate-fadeIn" onClick={onClose}>
      <div 
        className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden border border-gray-200/50 dark:border-gray-700/50 animate-scaleIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Enhanced Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-gray-50/80 to-white/80 dark:from-gray-700/50 dark:to-gray-800/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Search size={24} className="text-accent" />
              <h2 className="text-xl font-bold text-primary dark:text-white">Busca Inteligente</h2>
              <div className="flex items-center space-x-2">
                <Command size={16} className="text-gray-400" />
                <span className="text-sm text-gray-500">Ctrl+K</span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Enhanced Search Input */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Digite para buscar em projetos, tarefas, empresas, usuários..."
              className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:ring-4 focus:ring-accent/20 focus:border-accent transition-all duration-300 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-lg"
              autoFocus
            />
            {isSearching && (
              <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>

          {/* Search History */}
          {searchHistory.length > 0 && searchTerm.length === 0 && (
            <div className="mt-4">
              <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">Buscas recentes:</div>
              <div className="flex flex-wrap gap-2">
                {searchHistory.map((term, index) => (
                  <button
                    key={index}
                    onClick={() => setSearchTerm(term)}
                    className="px-3 py-1 bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-full text-sm hover:bg-gray-200 dark:hover:bg-gray-500 transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Enhanced Filters */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Filtros:</span>
            
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'Todos', icon: Search },
                { id: 'project', label: 'Projetos', icon: FileText },
                { id: 'task', label: 'Tarefas', icon: CheckSquare },
                { id: 'company', label: 'Empresas', icon: Building2 },
                { id: 'user', label: 'Usuários', icon: Users },
                { id: 'risk', label: 'Riscos', icon: AlertTriangle }
              ].map((type) => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.id}
                    onClick={() => {
                      if (type.id === 'all') {
                        setSelectedTypes(['all']);
                      } else {
                        setSelectedTypes(prev => {
                          const newTypes = prev.filter(t => t !== 'all');
                          if (newTypes.includes(type.id)) {
                            const filtered = newTypes.filter(t => t !== type.id);
                            return filtered.length === 0 ? ['all'] : filtered;
                          } else {
                            return [...newTypes, type.id];
                          }
                        });
                      }
                    }}
                    className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-medium transition-all duration-300 ${
                      selectedTypes.includes(type.id) || selectedTypes.includes('all')
                        ? 'bg-accent text-white shadow-lg'
                        : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                    }`}
                  >
                    <Icon size={14} />
                    <span>{type.label}</span>
                  </button>
                );
              })}
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-lg text-sm"
            >
              <option value="all">Todas as categorias</option>
              <option value="active">Ativo</option>
              <option value="completed">Concluído</option>
              <option value="pending">Pendente</option>
              <option value="critical">Crítico</option>
            </select>
          </div>
        </div>

        {/* Enhanced Results */}
        <div className="flex-1 overflow-hidden">
          {isSearching ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-300">Buscando...</p>
            </div>
          ) : results.length === 0 && searchTerm.length >= 2 ? (
            <div className="p-12 text-center">
              <Search className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-600 dark:text-gray-300 text-lg">Nenhum resultado encontrado</p>
              <p className="text-gray-500 dark:text-gray-400">Tente usar termos diferentes ou ajustar os filtros</p>
            </div>
          ) : searchTerm.length < 2 ? (
            <div className="p-12 text-center">
              <Search className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-600 dark:text-gray-300 text-lg">Digite pelo menos 2 caracteres para buscar</p>
              <p className="text-gray-500 dark:text-gray-400">Use Ctrl+K para abrir a busca rapidamente</p>
            </div>
          ) : (
            <VirtualizedList
              items={results}
              itemHeight={120}
              containerHeight={400}
              renderItem={renderSearchResult}
              className="p-2"
            />
          )}
        </div>

        {/* Enhanced Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
          <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-300">
            <div className="flex items-center space-x-4">
              {results.length > 0 && (
                <span>{results.length} resultado{results.length !== 1 ? 's' : ''} encontrado{results.length !== 1 ? 's' : ''}</span>
              )}
              <span>Pressione ESC para fechar</span>
            </div>
            <div className="flex items-center space-x-2">
              <Command size={14} />
              <span>Atalhos disponíveis</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};