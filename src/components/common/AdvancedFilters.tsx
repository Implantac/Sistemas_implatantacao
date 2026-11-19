import React, { useState } from 'react';
import { Filter } from 'lucide-react';

interface FilterOption {
  key: string;
  label: string;
  type: 'text' | 'select' | 'date' | 'number';
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
}

interface AdvancedFiltersProps {
  filters: FilterOption[];
  onFiltersChange: (filters: Record<string, unknown>) => void;
  onReset: () => void;
  className?: string;
}

export const AdvancedFilters: React.FC<AdvancedFiltersProps> = ({
  filters,
  onFiltersChange,
  onReset,
  className = ''
}) => {
  const [filterValues, setFilterValues] = useState<Record<string, unknown>>({});
  const [isOpen, setIsOpen] = useState(false);
  const [savedFilters, setSavedFilters] = useState<Array<{name: string, filters: Record<string, unknown>}>>([]);

  const handleFilterChange = (key: string, value: unknown) => {
    const newFilters = { ...filterValues, [key]: value };
    setFilterValues(newFilters);
    onFiltersChange(newFilters);
  };

  const handleReset = () => {
    setFilterValues({});
    onReset();
  };

  const saveCurrentFilters = () => {
    const name = prompt('Nome para este conjunto de filtros:');
    if (name && Object.keys(filterValues).length > 0) {
      setSavedFilters(prev => [...prev, { name, filters: { ...filterValues } }]);
    }
  };

  const loadSavedFilters = (savedFilter: {name: string, filters: Record<string, unknown>}) => {
    setFilterValues(savedFilter.filters);
    onFiltersChange(savedFilter.filters);
  };

  const activeFiltersCount = Object.values(filterValues).filter(value => 
    value !== '' && value !== null && value !== undefined
  ).length;
  const toInputValue = (value: unknown): string | number | readonly string[] => {
    if (typeof value === 'string' || typeof value === 'number') return value;
    if (Array.isArray(value) && value.every(item => typeof item === 'string')) return value;
    return '';
  };

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 ${className}`}>
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="flex items-center space-x-2 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
          >
            <Filter size={16} />
            <span className="font-medium">Filtros Avançados</span>
            {activeFiltersCount > 0 && (
              <span className="bg-accent text-white px-2 py-1 rounded-full text-xs font-bold">
                {activeFiltersCount}
              </span>
            )}
          </button>
          
          {activeFiltersCount > 0 && (
            <button
              onClick={handleReset}
              className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 mr-2"
            >
              Limpar Filtros
            </button>
          )}
          {activeFiltersCount > 0 && (
            <button
              onClick={saveCurrentFilters}
              className="text-sm text-accent hover:text-accent-dark"
            >
              Salvar Filtros
            </button>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filters.map((filter) => (
              <div key={filter.key}>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {filter.label}
                </label>
                
                {filter.type === 'select' ? (
                  <select
                    value={toInputValue(filterValues[filter.key])}
                    onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="">Todos</option>
                    {filter.options?.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : filter.type === 'date' ? (
                  <input
                    type="date"
                    value={toInputValue(filterValues[filter.key])}
                    onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                ) : filter.type === 'number' ? (
                  <input
                    type="number"
                    value={toInputValue(filterValues[filter.key])}
                    onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                    placeholder={filter.placeholder}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                ) : (
                  <input
                    type="text"
                    value={toInputValue(filterValues[filter.key])}
                    onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                    placeholder={filter.placeholder}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                )}
              </div>
            ))}
          </div>
          
          {/* Saved Filters */}
          {savedFilters.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Filtros Salvos:</h4>
              <div className="flex flex-wrap gap-2">
                {savedFilters.map((savedFilter, index) => (
                  <button
                    key={index}
                    onClick={() => loadSavedFilters(savedFilter)}
                    className="px-3 py-1 bg-accent-light text-accent-dark rounded-full text-sm hover:bg-accent hover:text-white transition-colors"
                  >
                    {savedFilter.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
