import React, { useState } from 'react';
import { Search, Filter, X, Calendar, Users, Building2, Tag, FileText, CheckSquare, AlertTriangle } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useDebounce } from '../../hooks/useDebounce';

interface SearchResult {
  id: string;
  type: 'project' | 'task' | 'company' | 'user' | 'risk' | 'document';
  title: string;
  description: string;
  metadata: Record<string, any>;
  relevance: number;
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
  const [dateFilter, setDateFilter] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  React.useEffect(() => {
    if (debouncedSearchTerm.length >= 2) {
      performSearch();
    } else {
      setResults([]);
    }
  }, [debouncedSearchTerm, selectedTypes, dateFilter]);

  const performSearch = async () => {
    setIsSearching(true);
    
    // Simulate search delay
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const searchResults: SearchResult[] = [];
    const term = debouncedSearchTerm.toLowerCase();

    // Search projects
    if (selectedTypes.includes('all') || selectedTypes.includes('project')) {
      projects.forEach(project => {
        const relevance = calculateRelevance(term, [
          project.name,
          project.description,
          project.manager.name
        ]);
        
        if (relevance > 0) {
          searchResults.push({
            id: project.id,
            type: 'project',
            title: project.name,
            description: project.description,
            metadata: {
              status: project.status,
              progress: project.progress,
              manager: project.manager.name,
              company: companies.find(c => c.id === project.companyId)?.fantasyName
            },
            relevance
          });
        }
      });
    }

    // Search tasks
    if (selectedTypes.includes('all') || selectedTypes.includes('task')) {
      tasks.forEach(task => {
        const relevance = calculateRelevance(term, [
          task.title,
          task.description,
          task.assignee.name,
          ...task.tags
        ]);
        
        if (relevance > 0) {
          searchResults.push({
            id: task.id,
            type: 'task',
            title: task.title,
            description: task.description,
            metadata: {
              status: task.status,
              priority: task.priority,
              assignee: task.assignee.name,
              dueDate: task.dueDate,
              progress: task.progress
            },
            relevance
          });
        }
      });
    }

    // Search companies
    if (selectedTypes.includes('all') || selectedTypes.includes('company')) {
      companies.forEach(company => {
        const relevance = calculateRelevance(term, [
          company.name,
          company.fantasyName,
          company.cnpj,
          company.email
        ]);
        
        if (relevance > 0) {
          searchResults.push({
            id: company.id,
            type: 'company',
            title: company.fantasyName,
            description: company.name,
            metadata: {
              cnpj: company.cnpj,
              status: company.contractData?.status || 'N/A',
              value: company.contractData?.value || 0,
              city: company.address.city
            },
            relevance
          });
        }
      });
    }

    // Search users
    if (selectedTypes.includes('all') || selectedTypes.includes('user')) {
      users.forEach(user => {
        const relevance = calculateRelevance(term, [
          user.name,
          user.email,
          user.role
        ]);
        
        if (relevance > 0) {
          searchResults.push({
            id: user.id,
            type: 'user',
            title: user.name,
            description: user.email,
            metadata: {
              role: user.role,
              company: companies.find(c => c.id === user.companyId)?.fantasyName || 'USE Sistemas',
              isActive: user.isActive,
              lastLogin: user.lastLogin
            },
            relevance
          });
        }
      });
    }

    // Search risks
    if (selectedTypes.includes('all') || selectedTypes.includes('risk')) {
      risks.forEach(risk => {
        const relevance = calculateRelevance(term, [
          risk.title,
          risk.description,
          risk.mitigation,
          risk.owner.name
        ]);
        
        if (relevance > 0) {
          searchResults.push({
            id: risk.id,
            type: 'risk',
            title: risk.title,
            description: risk.description,
            metadata: {
              level: risk.level,
              status: risk.status,
              probability: risk.probability,
              impact: risk.impact,
              owner: risk.owner.name
            },
            relevance
          });
        }
      });
    }

    // Sort by relevance
    searchResults.sort((a, b) => b.relevance - a.relevance);
    setResults(searchResults.slice(0, 20)); // Limit to top 20 results
    setIsSearching(false);
  };

  const calculateRelevance = (term: string, fields: string[]): number => {
    let score = 0;
    
    fields.forEach(field => {
      if (field && field.toLowerCase().includes(term)) {
        // Exact match gets higher score
        if (field.toLowerCase() === term) {
          score += 100;
        } else if (field.toLowerCase().startsWith(term)) {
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
    switch (type) {
      case 'project':
        return 'Projeto';
      case 'task':
        return 'Tarefa';
      case 'company':
        return 'Empresa';
      case 'user':
        return 'Usuário';
      case 'risk':
        return 'Risco';
      default:
        return 'Item';
    }
  };

  const toggleType = (type: string) => {
    if (type === 'all') {
      setSelectedTypes(['all']);
    } else {
      setSelectedTypes(prev => {
        const newTypes = prev.filter(t => t !== 'all');
        if (newTypes.includes(type)) {
          const filtered = newTypes.filter(t => t !== type);
          return filtered.length === 0 ? ['all'] : filtered;
        } else {
          return [...newTypes, type];
        }
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-start justify-center z-50 p-4 pt-20 animate-fadeIn" onClick={onClose}>
      <div 
        className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden border border-gray-200/50 dark:border-gray-700/50 animate-scaleIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-gray-50/80 to-white/80 dark:from-gray-700/50 dark:to-gray-800/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Search size={24} className="text-accent" />
              <h2 className="text-xl font-bold text-primary dark:text-white">Busca Avançada</h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Search Input */}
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
          </div>
        </div>

        {/* Filters */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Filtrar por tipo:</span>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'Todos' },
                { id: 'project', label: 'Projetos' },
                { id: 'task', label: 'Tarefas' },
                { id: 'company', label: 'Empresas' },
                { id: 'user', label: 'Usuários' },
                { id: 'risk', label: 'Riscos' }
              ].map((type) => (
                <button
                  key={type.id}
                  onClick={() => toggleType(type.id)}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-all duration-300 ${
                    selectedTypes.includes(type.id) || selectedTypes.includes('all')
                      ? 'bg-accent text-white shadow-lg'
                      : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                  }`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto max-h-96">
          {isSearching ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-300">Buscando...</p>
            </div>
          ) : results.length === 0 && searchTerm.length >= 2 ? (
            <div className="p-12 text-center">
              <Search className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-600 dark:text-gray-300 text-lg">Nenhum resultado encontrado</p>
              <p className="text-gray-500 dark:text-gray-400">Tente usar termos diferentes</p>
            </div>
          ) : searchTerm.length < 2 ? (
            <div className="p-12 text-center">
              <Search className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-600 dark:text-gray-300 text-lg">Digite pelo menos 2 caracteres para buscar</p>
            </div>
          ) : (
            <div className="p-6 space-y-3">
              {results.map((result) => (
                <div
                  key={`${result.type}-${result.id}`}
                  onClick={() => onResultClick(result)}
                  className="p-4 border border-gray-200 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-all duration-300 hover:shadow-lg hover:scale-[1.02]"
                >
                  <div className="flex items-start space-x-3">
                    {getTypeIcon(result.type)}
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <h4 className="font-semibold text-primary dark:text-white">{result.title}</h4>
                        <span className="bg-gray-100 dark:bg-gray-600 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full text-xs font-medium">
                          {getTypeLabel(result.type)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{result.description}</p>
                      
                      {/* Metadata */}
                      <div className="flex flex-wrap gap-2 text-xs">
                        {Object.entries(result.metadata).map(([key, value]) => (
                          <span key={key} className="bg-accent-light text-accent-dark px-2 py-1 rounded-full">
                            {key}: {typeof value === 'string' ? value : JSON.stringify(value)}
                          </span>
                        ))}
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="text-xs text-gray-500 mb-1">Relevância</div>
                      <div className="text-sm font-bold text-accent">{result.relevance}%</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
          <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-300">
            <span>
              {results.length > 0 && `${results.length} resultado${results.length !== 1 ? 's' : ''} encontrado${results.length !== 1 ? 's' : ''}`}
            </span>
            <span>Pressione ESC para fechar</span>
          </div>
        </div>
      </div>
    </div>
  );
};