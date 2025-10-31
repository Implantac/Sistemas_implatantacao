import React, { useState, useEffect, useRef } from 'react';
import { Search, Building2, Users, FolderKanban, CheckSquare, AlertTriangle, X, ArrowRight } from 'lucide-react';
import { useData } from '../../contexts/DataContext';

interface SearchResult {
  id: string;
  type: 'company' | 'user' | 'project' | 'task' | 'risk';
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

interface GlobalSearchProps {
  onClose?: () => void;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({ onClose }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { companies, users, projects, tasks, risks } = useData();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setResults([]);
      return;
    }

    const term = searchTerm.toLowerCase();
    const searchResults: SearchResult[] = [];

    companies.forEach(company => {
      if (
        company.name.toLowerCase().includes(term) ||
        company.fantasyName.toLowerCase().includes(term) ||
        company.cnpj.includes(term)
      ) {
        searchResults.push({
          id: `company-${company.id}`,
          type: 'company',
          title: company.fantasyName,
          subtitle: `${company.name} - ${company.cnpj}`,
          icon: <Building2 size={20} className="text-blue-500" />,
          onSelect: () => {
            console.log('Navigate to company:', company.id);
            onClose?.();
          }
        });
      }
    });

    users.forEach(user => {
      if (
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        user.role.toLowerCase().includes(term)
      ) {
        searchResults.push({
          id: `user-${user.id}`,
          type: 'user',
          title: user.name,
          subtitle: `${user.email} - ${user.role}`,
          icon: <Users size={20} className="text-green-500" />,
          onSelect: () => {
            console.log('Navigate to user:', user.id);
            onClose?.();
          }
        });
      }
    });

    projects.forEach(project => {
      if (
        project.name.toLowerCase().includes(term) ||
        (project.description || '').toLowerCase().includes(term) ||
        project.status.toLowerCase().includes(term)
      ) {
        searchResults.push({
          id: `project-${project.id}`,
          type: 'project',
          title: project.name,
          subtitle: `${(project.description || '').substring(0, 50)}... - ${project.status}`,
          icon: <FolderKanban size={20} className="text-purple-500" />,
          onSelect: () => {
            console.log('Navigate to project:', project.id);
            onClose?.();
          }
        });
      }
    });

    tasks.forEach(task => {
      if (
        task.title.toLowerCase().includes(term) ||
        (task.description || '').toLowerCase().includes(term) ||
        task.status.toLowerCase().includes(term)
      ) {
        searchResults.push({
          id: `task-${task.id}`,
          type: 'task',
          title: task.title,
          subtitle: `${task.status} - ${task.priority}`,
          icon: <CheckSquare size={20} className="text-orange-500" />,
          onSelect: () => {
            console.log('Navigate to task:', task.id);
            onClose?.();
          }
        });
      }
    });

    risks.forEach(risk => {
      if (
        risk.title.toLowerCase().includes(term) ||
        (risk.description || '').toLowerCase().includes(term) ||
        risk.level.toLowerCase().includes(term)
      ) {
        searchResults.push({
          id: `risk-${risk.id}`,
          type: 'risk',
          title: risk.title,
          subtitle: `${risk.level} - ${risk.status}`,
          icon: <AlertTriangle size={20} className="text-red-500" />,
          onSelect: () => {
            console.log('Navigate to risk:', risk.id);
            onClose?.();
          }
        });
      }
    });

    setResults(searchResults.slice(0, 10));
    setSelectedIndex(0);
  }, [searchTerm, companies, users, projects, tasks, risks, onClose]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      results[selectedIndex].onSelect();
    } else if (e.key === 'Escape') {
      onClose?.();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start justify-center pt-20">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden animate-slideInFromTop">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center space-x-3">
          <Search className="text-gray-400" size={24} />
          <input
            ref={inputRef}
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Buscar empresas, usuários, projetos, tarefas, riscos..."
            className="flex-1 bg-transparent border-none outline-none text-lg text-gray-900 dark:text-white placeholder-gray-400"
          />
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {searchTerm && (
          <div className="max-h-96 overflow-y-auto">
            {results.length === 0 ? (
              <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                <Search size={48} className="mx-auto mb-4 opacity-50" />
                <p>Nenhum resultado encontrado para "{searchTerm}"</p>
              </div>
            ) : (
              <div className="p-2">
                {results.map((result, index) => (
                  <button
                    key={result.id}
                    onClick={result.onSelect}
                    className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-colors ${
                      index === selectedIndex
                        ? 'bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-500'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-700/50 border-2 border-transparent'
                    }`}
                  >
                    <div className="flex-shrink-0">{result.icon}</div>
                    <div className="flex-1 text-left">
                      <div className="font-semibold text-gray-900 dark:text-white">
                        {result.title}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {result.subtitle}
                      </div>
                    </div>
                    <ArrowRight size={16} className="text-gray-400" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="p-3 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center space-x-4">
              <span className="flex items-center space-x-1">
                <kbd className="px-2 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded">↑</kbd>
                <kbd className="px-2 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded">↓</kbd>
                <span>Navegar</span>
              </span>
              <span className="flex items-center space-x-1">
                <kbd className="px-2 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded">Enter</kbd>
                <span>Selecionar</span>
              </span>
            </div>
            <span className="flex items-center space-x-1">
              <kbd className="px-2 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded">Esc</kbd>
              <span>Fechar</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
