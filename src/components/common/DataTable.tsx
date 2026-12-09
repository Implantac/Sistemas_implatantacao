import React, { useState } from 'react';
import { ChevronUp, ChevronDown, Search, Filter, Download } from 'lucide-react';
import { Pagination } from './Pagination';
import { usePagination } from '../../hooks/usePagination';
import { useDebounce } from '../../hooks/useDebounce';
import { LoadingSpinner } from './LoadingSpinner';
import { EmptyState } from './EmptyState';
import { FileText } from 'lucide-react';

interface Column {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: unknown, row: any) => React.ReactNode;
}

interface DataTableProps {
  data: any[];
  columns: Column[];
  searchable?: boolean;
  searchPlaceholder?: string;
  itemsPerPage?: number;
  onRowClick?: (row: any) => void;
  loading?: boolean;
  exportable?: boolean;
  onExport?: () => void;
  selectable?: boolean;
  selectedItems?: string[];
  onSelectionChange?: (selectedIds: string[]) => void;
  bulkActions?: Array<{
    id: string;
    label: string;
    icon: React.ComponentType<{ size?: string | number; className?: string }>;
    variant: 'primary' | 'secondary' | 'danger';
  }>;
  onBulkAction?: (actionId: string, selectedIds: string[]) => void;
}

export const DataTable: React.FC<DataTableProps> = ({
  data,
  columns,
  searchable = true,
  searchPlaceholder = 'Buscar...',
  itemsPerPage = 10,
  onRowClick,
  loading = false,
  exportable = false,
  onExport,
  selectable = false,
  selectedItems = [],
  onSelectionChange,
  bulkActions = [],
  onBulkAction
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: 'asc' | 'desc';
  } | null>(null);
  const [selectAll, setSelectAll] = useState(false);

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // Filter data based on search
  const filteredData = React.useMemo(() => {
    if (!debouncedSearchTerm) return data;
    
    return data.filter(item =>
      columns.some(column => {
        const value = item[column.key];
        return value?.toString().toLowerCase().includes(debouncedSearchTerm.toLowerCase());
      })
    );
  }, [data, debouncedSearchTerm, columns]);

  // Sort data
  const sortedData = React.useMemo(() => {
    if (!sortConfig) return filteredData;

    return [...filteredData].sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];
      const normalizeValue = (value: unknown): string | number => {
        if (typeof value === 'number') return value;
        if (typeof value === 'string') return value.toLowerCase();
        if (value instanceof Date) return value.getTime();
        if (value == null) return '';
        return String(value).toLowerCase();
      };
      const normalizedA = normalizeValue(aValue);
      const normalizedB = normalizeValue(bValue);

      if (normalizedA < normalizedB) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (normalizedA > normalizedB) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }, [filteredData, sortConfig]);

  const {
    currentPage,
    totalPages,
    paginatedData,
    goToPage,
    hasNextPage,
    hasPrevPage
  } = usePagination({
    data: sortedData,
    itemsPerPage
  });

  const handleSort = (key: string) => {
    if (!columns.find(col => col.key === key)?.sortable) return;
    
    let direction: 'asc' | 'desc' = 'asc';
    
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    
    setSortConfig({ key, direction });
  };

  const handleSelectAll = () => {
    if (selectAll) {
      onSelectionChange?.([]);
    } else {
      onSelectionChange?.(paginatedData.map((item, index) => item.id || index.toString()));
    }
    setSelectAll(!selectAll);
  };

  const handleSelectItem = (itemId: string) => {
    if (selectedItems.includes(itemId)) {
      onSelectionChange?.(selectedItems.filter(id => id !== itemId));
    } else {
      onSelectionChange?.([...selectedItems, itemId]);
    }
  };

  const getSortIcon = (key: string) => {
    if (!sortConfig || sortConfig.key !== key) {
      return null;
    }
    
    return sortConfig.direction === 'asc' ? (
      <ChevronUp size={16} className="ml-1" />
    ) : (
      <ChevronDown size={16} className="ml-1" />
    );
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 overflow-hidden shadow-soft">
      {searchable && (
        <div className="p-6 border-b border-gray-200/50 dark:border-gray-700/50 bg-gradient-to-r from-gray-50/80 to-white/80 dark:from-gray-700/50 dark:to-gray-800/50 backdrop-blur-sm">
          <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-accent transition-colors duration-300" size={18} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-2xl focus:ring-4 focus:ring-accent/20 focus:border-accent transition-all duration-300 bg-white/90 dark:bg-gray-700/90 backdrop-blur-sm text-gray-900 dark:text-white shadow-lg hover:shadow-xl"
              />
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg flex items-center space-x-2 transition-colors ${
                  showFilters ? 'bg-gradient-to-r from-accent to-accent-dark text-white border-accent shadow-lg' : 'text-gray-600 dark:text-gray-300 hover:bg-gradient-to-r hover:from-gray-100 hover:to-gray-200 dark:hover:from-gray-600 dark:hover:to-gray-500 hover:shadow-lg'
                }`}
              >
                <Filter size={18} />
                <span className="hidden sm:inline">Filtros</span>
              </button>
              
              {exportable && (
                <button
                  onClick={onExport}
                  className="px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-2xl flex items-center space-x-2 text-gray-600 dark:text-gray-300 hover:bg-gradient-to-r hover:from-gray-100 hover:to-gray-200 dark:hover:from-gray-600 dark:hover:to-gray-500 transition-all duration-300 hover:shadow-lg hover:scale-105"
                >
                  <Download size={18} />
                  <span className="hidden sm:inline">Exportar</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="p-12">
          <LoadingSpinner text="Carregando dados..." />
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600 border-b-2 border-gray-200/50 dark:border-gray-600/50">
            <tr>
              {selectable && (
                <th className="px-6 py-4 text-left">
                  <input
                    type="checkbox"
                    checked={selectAll}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-accent focus:ring-accent"
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`px-6 py-4 text-left text-sm font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider ${
                    column.sortable ? 'cursor-pointer hover:bg-gray-100/50 dark:hover:bg-gray-600/50 transition-all duration-300' : ''
                  }`}
                  onClick={() => column.sortable && handleSort(column.key)}
                >
                  <div className="flex items-center space-x-1">
                    {column.label}
                    {column.sortable && getSortIcon(column.key)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          {!loading && (
            <tbody className="bg-white/90 dark:bg-gray-800/90 divide-y divide-gray-200/50 dark:divide-gray-700/50">
              {paginatedData.map((row, index) => (
                <tr
                  key={index}
                  className={`hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100/50 dark:hover:from-gray-700 dark:hover:to-gray-600/50 transition-all duration-300 ${
                    onRowClick ? 'cursor-pointer' : ''
                  }`}
                  onClick={() => onRowClick?.(row)}
                >
                  {selectable && (
                    <td className="px-6 py-5 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedItems.includes(row.id || index.toString())}
                        onChange={() => handleSelectItem(row.id || index.toString())}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded border-gray-300 text-accent focus:ring-accent"
                      />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td key={column.key} className="px-6 py-5 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {column.render ? column.render(row[column.key], row) : row[column.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          )}
        </table>
      </div>

      {!loading && paginatedData.length === 0 && (
        <EmptyState
          icon={FileText}
          title="Nenhum resultado encontrado"
          description="Tente ajustar os filtros ou termo de busca"
        />
      )}

      {/* Bulk Actions */}
      {selectable && selectedItems.length > 0 && bulkActions.length > 0 && (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 p-6 z-40 animate-slideInFromBottom">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <span className="font-semibold text-primary dark:text-white">
                {selectedItems.length} itens selecionados
              </span>
            </div>
            
            <div className="flex items-center space-x-3">
              {bulkActions.map((action) => {
                const Icon = action.icon;
                const getVariantClasses = () => {
                  switch (action.variant) {
                    case 'primary':
                      return 'bg-accent text-white hover:bg-accent-dark';
                    case 'danger':
                      return 'bg-red-500 text-white hover:bg-red-600';
                    default:
                      return 'bg-gray-500 text-white hover:bg-gray-600';
                  }
                };
                
                return (
                  <button
                    key={action.id}
                    onClick={() => onBulkAction?.(action.id, selectedItems)}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${getVariantClasses()}`}
                  >
                    <Icon size={16} />
                    <span>{action.label}</span>
                  </button>
                );
              })}
            </div>
            
            <button
              onClick={() => onSelectionChange?.([])}
              className="text-sm text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 font-medium"
            >
              Limpar Seleção
            </button>
          </div>
        </div>
      )}

      {!loading && paginatedData.length > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={goToPage}
          hasNextPage={hasNextPage}
          hasPrevPage={hasPrevPage}
        />
      )}
    </div>
  );
};
