import React, { useState } from 'react';
import {
  Upload,
  Download,
  FileText,
  Table,
  Database,
  CheckCircle,
  AlertTriangle,
  X,
  ArrowRight,
  ArrowLeft,
  Settings,
  Eye,
  RefreshCw,
  Filter
} from 'lucide-react';

interface DataMapping {
  sourceField: string;
  targetField: string;
  transform?: string;
}

interface ImportConfig {
  format: 'csv' | 'excel' | 'json' | 'xml';
  hasHeader: boolean;
  delimiter?: string;
  encoding?: string;
  mappings: DataMapping[];
}

interface ExportConfig {
  format: 'csv' | 'excel' | 'json' | 'xml' | 'pdf';
  includeHeaders: boolean;
  fields: string[];
  filters?: Record<string, any>;
}

type WizardStep = 'select-action' | 'upload-file' | 'map-fields' | 'validate' | 'import' | 'export-config' | 'export-download';

export const ImportExportWizard: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [action, setAction] = useState<'import' | 'export' | null>(null);
  const [currentStep, setCurrentStep] = useState<WizardStep>('select-action');
  const [file, setFile] = useState<File | null>(null);
  const [importConfig, setImportConfig] = useState<ImportConfig>({
    format: 'csv',
    hasHeader: true,
    delimiter: ',',
    encoding: 'utf-8',
    mappings: []
  });
  const [exportConfig, setExportConfig] = useState<ExportConfig>({
    format: 'csv',
    includeHeaders: true,
    fields: [],
    filters: {}
  });
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [importProgress, setImportProgress] = useState(0);

  const availableFields = [
    { id: 'name', label: 'Nome', type: 'string' },
    { id: 'email', label: 'Email', type: 'string' },
    { id: 'phone', label: 'Telefone', type: 'string' },
    { id: 'department', label: 'Departamento', type: 'string' },
    { id: 'role', label: 'Cargo', type: 'string' },
    { id: 'salary', label: 'Salário', type: 'number' },
    { id: 'hireDate', label: 'Data de Contratação', type: 'date' },
    { id: 'status', label: 'Status', type: 'string' }
  ];

  const formats = [
    { id: 'csv', label: 'CSV', icon: <FileText size={20} /> },
    { id: 'excel', label: 'Excel', icon: <Table size={20} /> },
    { id: 'json', label: 'JSON', icon: <Database size={20} /> },
    { id: 'xml', label: 'XML', icon: <FileText size={20} /> },
    { id: 'pdf', label: 'PDF', icon: <FileText size={20} />, exportOnly: true }
  ];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (uploadedFile) {
      setFile(uploadedFile);
      parseFile(uploadedFile);
    }
  };

  const parseFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;

      if (importConfig.format === 'csv') {
        const lines = content.split('\n');
        const headers = lines[0].split(importConfig.delimiter || ',');
        const data = lines.slice(1, 6).map(line => {
          const values = line.split(importConfig.delimiter || ',');
          const row: any = {};
          headers.forEach((header, index) => {
            row[header.trim()] = values[index]?.trim();
          });
          return row;
        });
        setPreviewData(data);

        setImportConfig(prev => ({
          ...prev,
          mappings: headers.map(header => ({
            sourceField: header.trim(),
            targetField: '',
            transform: undefined
          }))
        }));
      }
    };
    reader.readAsText(file);
  };

  const validateData = () => {
    const errors: string[] = [];

    const unmappedFields = importConfig.mappings.filter(m => !m.targetField);
    if (unmappedFields.length > 0) {
      errors.push(`${unmappedFields.length} campos não mapeados`);
    }

    if (previewData.length === 0) {
      errors.push('Nenhum dado para importar');
    }

    const emailFields = importConfig.mappings.filter(m => m.targetField === 'email');
    if (emailFields.length > 0) {
      const invalidEmails = previewData.filter(row => {
        const email = row[emailFields[0].sourceField];
        return email && !email.includes('@');
      });
      if (invalidEmails.length > 0) {
        errors.push(`${invalidEmails.length} emails inválidos detectados`);
      }
    }

    setValidationErrors(errors);
    return errors.length === 0;
  };

  const performImport = () => {
    setCurrentStep('import');
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setImportProgress(progress);

      if (progress >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          alert('Importação concluída com sucesso!');
          resetWizard();
        }, 500);
      }
    }, 300);
  };

  const performExport = () => {
    const data = generateExportData();
    const blob = new Blob([data], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `export.${exportConfig.format}`;
    a.click();

    alert('Exportação iniciada!');
    resetWizard();
  };

  const generateExportData = () => {
    return 'name,email,phone\nJohn Doe,john@example.com,123456789';
  };

  const resetWizard = () => {
    setIsOpen(false);
    setAction(null);
    setCurrentStep('select-action');
    setFile(null);
    setPreviewData([]);
    setValidationErrors([]);
    setImportProgress(0);
  };

  const nextStep = () => {
    if (action === 'import') {
      const steps: WizardStep[] = ['select-action', 'upload-file', 'map-fields', 'validate', 'import'];
      const currentIndex = steps.indexOf(currentStep);
      if (currentIndex < steps.length - 1) {
        if (currentStep === 'validate' && validationErrors.length > 0) {
          return;
        }
        setCurrentStep(steps[currentIndex + 1]);
      }
    } else {
      const steps: WizardStep[] = ['select-action', 'export-config', 'export-download'];
      const currentIndex = steps.indexOf(currentStep);
      if (currentIndex < steps.length - 1) {
        setCurrentStep(steps[currentIndex + 1]);
      }
    }
  };

  const prevStep = () => {
    if (action === 'import') {
      const steps: WizardStep[] = ['select-action', 'upload-file', 'map-fields', 'validate', 'import'];
      const currentIndex = steps.indexOf(currentStep);
      if (currentIndex > 0) {
        setCurrentStep(steps[currentIndex - 1]);
      }
    } else {
      const steps: WizardStep[] = ['select-action', 'export-config', 'export-download'];
      const currentIndex = steps.indexOf(currentStep);
      if (currentIndex > 0) {
        setCurrentStep(steps[currentIndex - 1]);
      }
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 'select-action':
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white text-center mb-6">
              O que você deseja fazer?
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => {
                  setAction('import');
                  setCurrentStep('upload-file');
                }}
                className="p-8 border-2 border-gray-300 dark:border-gray-600 rounded-2xl hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all group"
              >
                <Upload className="w-12 h-12 mx-auto mb-4 text-blue-500" />
                <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                  Importar Dados
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Carregue dados de arquivos externos para o sistema
                </p>
              </button>

              <button
                onClick={() => {
                  setAction('export');
                  setCurrentStep('export-config');
                }}
                className="p-8 border-2 border-gray-300 dark:border-gray-600 rounded-2xl hover:border-green-500 hover:bg-green-50 dark:hover:bg-green-900/20 transition-all group"
              >
                <Download className="w-12 h-12 mx-auto mb-4 text-green-500" />
                <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                  Exportar Dados
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Baixe dados do sistema em diversos formatos
                </p>
              </button>
            </div>
          </div>
        );

      case 'upload-file':
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              Selecione o arquivo para importar
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Formato do Arquivo
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {formats.filter(f => !f.exportOnly).map(format => (
                    <button
                      key={format.id}
                      onClick={() => setImportConfig({ ...importConfig, format: format.id as any })}
                      className={`p-3 border-2 rounded-lg flex flex-col items-center space-y-2 transition-all ${
                        importConfig.format === format.id
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-gray-300 dark:border-gray-600'
                      }`}
                    >
                      {format.icon}
                      <span className="text-xs font-medium">{format.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-2xl p-12 text-center hover:border-blue-500 transition-colors">
                <input
                  type="file"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                  accept=".csv,.xlsx,.json,.xml"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <Upload className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                  {file ? (
                    <div>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        {file.name}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {(file.size / 1024).toFixed(2)} KB
                      </p>
                    </div>
                  ) : (
                    <>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        Clique para selecionar um arquivo
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        ou arraste e solte aqui
                      </p>
                    </>
                  )}
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={importConfig.hasHeader}
                      onChange={(e) => setImportConfig({ ...importConfig, hasHeader: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      Primeira linha é cabeçalho
                    </span>
                  </label>
                </div>

                {importConfig.format === 'csv' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Delimitador
                    </label>
                    <select
                      value={importConfig.delimiter}
                      onChange={(e) => setImportConfig({ ...importConfig, delimiter: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                    >
                      <option value=",">Vírgula (,)</option>
                      <option value=";">Ponto e vírgula (;)</option>
                      <option value="\t">Tab</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      case 'map-fields':
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              Mapeamento de Campos
            </h3>

            <div className="space-y-3">
              {importConfig.mappings.map((mapping, index) => (
                <div key={index} className="flex items-center space-x-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Campo de Origem
                    </label>
                    <input
                      type="text"
                      value={mapping.sourceField}
                      readOnly
                      className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm"
                    />
                  </div>

                  <ArrowRight className="text-gray-400 flex-shrink-0" size={20} />

                  <div className="flex-1">
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Campo de Destino
                    </label>
                    <select
                      value={mapping.targetField}
                      onChange={(e) => {
                        const newMappings = [...importConfig.mappings];
                        newMappings[index].targetField = e.target.value;
                        setImportConfig({ ...importConfig, mappings: newMappings });
                      }}
                      className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm"
                    >
                      <option value="">Selecione...</option>
                      {availableFields.map(field => (
                        <option key={field.id} value={field.id}>
                          {field.label} ({field.type})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>

            {previewData.length > 0 && (
              <div className="mt-6">
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center space-x-2">
                  <Eye size={16} />
                  <span>Preview dos Dados (primeiras 5 linhas)</span>
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-100 dark:bg-gray-700">
                        {Object.keys(previewData[0] || {}).map(key => (
                          <th key={key} className="px-3 py-2 text-left font-medium">
                            {key}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.map((row, i) => (
                        <tr key={i} className="border-t border-gray-200 dark:border-gray-600">
                          {Object.values(row).map((value: any, j) => (
                            <td key={j} className="px-3 py-2">
                              {value}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );

      case 'validate':
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              Validação dos Dados
            </h3>

            {validationErrors.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center space-x-2 text-red-600">
                  <AlertTriangle size={24} />
                  <span className="font-semibold">
                    {validationErrors.length} problema(s) encontrado(s)
                  </span>
                </div>

                {validationErrors.map((error, index) => (
                  <div key={index} className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                    <p className="text-sm text-red-800 dark:text-red-300">
                      {error}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <p className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Todos os dados estão válidos!
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {previewData.length} registros prontos para importar
                </p>
              </div>
            )}

            <button
              onClick={() => {
                validateData();
              }}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              <RefreshCw size={18} />
              <span>Revalidar Dados</span>
            </button>
          </div>
        );

      case 'import':
        return (
          <div className="space-y-6 text-center py-8">
            <div className="inline-block p-6 bg-blue-100 dark:bg-blue-900/30 rounded-full mb-4">
              <Database className="w-16 h-16 text-blue-600" />
            </div>

            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              Importando Dados...
            </h3>

            <div className="max-w-md mx-auto">
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4">
                <div
                  className="h-4 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-300"
                  style={{ width: `${importProgress}%` }}
                />
              </div>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                {importProgress}% concluído
              </p>
            </div>
          </div>
        );

      case 'export-config':
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              Configurar Exportação
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Formato de Exportação
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {formats.map(format => (
                    <button
                      key={format.id}
                      onClick={() => setExportConfig({ ...exportConfig, format: format.id as any })}
                      className={`p-3 border-2 rounded-lg flex flex-col items-center space-y-2 transition-all ${
                        exportConfig.format === format.id
                          ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                          : 'border-gray-300 dark:border-gray-600'
                      }`}
                    >
                      {format.icon}
                      <span className="text-xs font-medium">{format.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Campos para Exportar
                </label>
                <div className="space-y-2">
                  {availableFields.map(field => (
                    <label key={field.id} className="flex items-center space-x-2 p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded">
                      <input
                        type="checkbox"
                        checked={exportConfig.fields.includes(field.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setExportConfig({
                              ...exportConfig,
                              fields: [...exportConfig.fields, field.id]
                            });
                          } else {
                            setExportConfig({
                              ...exportConfig,
                              fields: exportConfig.fields.filter(f => f !== field.id)
                            });
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {field.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={exportConfig.includeHeaders}
                    onChange={(e) => setExportConfig({ ...exportConfig, includeHeaders: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    Incluir cabeçalhos
                  </span>
                </label>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 'upload-file':
        return file !== null;
      case 'map-fields':
        return importConfig.mappings.every(m => m.targetField);
      case 'validate':
        return validationErrors.length === 0;
      case 'export-config':
        return exportConfig.fields.length > 0;
      default:
        return true;
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all shadow-lg"
      >
        <Database size={20} />
        <span>Importar/Exportar</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Assistente de Importação/Exportação
              </h2>
              <button
                onClick={resetWizard}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {renderStepContent()}
            </div>

            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <button
                onClick={prevStep}
                disabled={currentStep === 'select-action' || currentStep === 'import'}
                className="flex items-center space-x-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowLeft size={18} />
                <span>Voltar</span>
              </button>

              {currentStep !== 'import' && currentStep !== 'select-action' && (
                <button
                  onClick={() => {
                    if (currentStep === 'validate' && canProceed()) {
                      performImport();
                    } else if (currentStep === 'export-config') {
                      performExport();
                    } else {
                      nextStep();
                    }
                  }}
                  disabled={!canProceed()}
                  className="flex items-center space-x-2 px-6 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>
                    {currentStep === 'validate' ? 'Importar' : currentStep === 'export-config' ? 'Exportar' : 'Próximo'}
                  </span>
                  <ArrowRight size={18} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
