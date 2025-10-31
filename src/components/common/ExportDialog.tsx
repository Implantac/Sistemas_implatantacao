import React, { useState } from 'react';
import { X, Download, FileText, File, BarChart3, Code, Globe } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { exportToCSV, exportToExcel, exportToPDF, exportToJSON, exportToHTML, formatDataForExport } from '../../utils/exportUtils';

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  data: any[];
  filename: string;
}

export const ExportDialog: React.FC<ExportDialogProps> = ({
  isOpen,
  onClose,
  title,
  data,
  filename
}) => {
  const { showSuccess, showInfo, showError } = useToast();
  const [format, setFormat] = useState<'csv' | 'excel' | 'pdf' | 'json' | 'html'>('csv');
  const [includeHeaders, setIncludeHeaders] = useState(true);
  const [selectedFields, setSelectedFields] = useState<string[]>([]);

  if (!isOpen) return null;

  const handleExport = () => {
    showInfo('Exportando', `Gerando arquivo ${format.toUpperCase()}...`);
    
    try {
      const formattedData = formatDataForExport(data, format);
      
      switch (format) {
        case 'csv':
          exportToCSV(formattedData, filename);
          break;
        case 'excel':
          exportToExcel(formattedData, filename);
          break;
        case 'pdf':
          exportToPDF(formattedData, filename);
          break;
        case 'json':
          exportToJSON(formattedData, filename);
          break;
        case 'html':
          exportToHTML(formattedData, filename, title);
          break;
      }
      
      setTimeout(() => {
        showSuccess('Exportação Concluída', `${title} exportado como ${filename}.${format}`);
        onClose();
      }, 1000);
    } catch (error) {
      showError('Erro na Exportação', 'Ocorreu um erro ao exportar os dados');
    }
  };

  const getFormatIcon = (formatType: string) => {
    switch (formatType) {
      case 'csv':
        return <File size={20} className="text-green-500" />;
      case 'excel':
        return <BarChart3 size={20} className="text-blue-500" />;
      case 'json':
        return <Code size={20} className="text-purple-500" />;
      case 'html':
        return <Globe size={20} className="text-orange-500" />;
      case 'pdf':
        return <FileText size={20} className="text-red-500" />;
      default:
        return <File size={20} className="text-gray-500" />;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn" onClick={onClose}>
      <div 
        className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-2xl max-w-md w-full border border-gray-200/50 dark:border-gray-700/50 animate-scaleIn"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-primary dark:text-white">
            Exportar {title}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Formato do Arquivo
            </label>
            <div className="grid grid-cols-5 gap-3">
              {['csv', 'excel', 'pdf', 'json', 'html'].map((formatType) => (
                <button
                  key={formatType}
                  onClick={() => setFormat(formatType as any)}
                  className={`flex flex-col items-center p-4 border-2 rounded-xl transition-all duration-300 ${
                    format === formatType
                      ? 'border-accent bg-accent-light'
                      : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                  }`}
                >
                  {getFormatIcon(formatType)}
                  <span className="text-sm font-medium mt-2 capitalize">{formatType}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={includeHeaders}
                onChange={(e) => setIncludeHeaders(e.target.checked)}
                className="rounded border-gray-300 text-accent focus:ring-accent"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Incluir cabeçalhos</span>
            </label>
          </div>

          <div className="text-sm text-gray-600 dark:text-gray-300">
            <p>Será exportado: <strong>{data.length}</strong> registros</p>
            <p>Nome do arquivo: <strong>{filename}.{format}</strong></p>
          </div>
        </div>

        <div className="flex justify-end space-x-3 p-6 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-accent text-white hover:bg-accent-dark rounded-lg transition-colors flex items-center space-x-2"
          >
            <Download size={16} />
            <span>Exportar</span>
          </button>
        </div>
      </div>
    </div>
  );
};