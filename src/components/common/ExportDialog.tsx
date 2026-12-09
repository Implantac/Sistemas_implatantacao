import React, { useState } from 'react';
import { X, Download } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { exportToCSV, exportToJSON, formatDataForExport } from '../../utils/exportUtils';

interface ExportDialogProps { isOpen: boolean; onClose: () => void; title: string; data: any[]; filename: string; }

export const ExportDialog: React.FC<ExportDialogProps> = ({ isOpen, onClose, title, data, filename }) => {
  const { showSuccess, showError } = useToast();
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  if (!isOpen) return null;
  const handleExport = () => {
    try {
      if (!data.length) throw new Error('Não há registros para exportar.');
      const formatted = formatDataForExport(data, format);
      if (format === 'csv') exportToCSV(formatted, filename); else exportToJSON(formatted, filename);
      showSuccess('Download iniciado', `Arquivo ${filename}.${format} solicitado ao navegador.`);
      onClose();
    } catch (error) {
      showError('Erro na exportação', error instanceof Error ? error.message : 'Não foi possível iniciar o download.');
    }
  };
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
    <div role="dialog" aria-modal="true" aria-label={`Exportar ${title}`} className="w-full max-w-md rounded-2xl bg-white p-6 dark:bg-gray-800" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Exportar {title}</h2><button onClick={onClose} aria-label="Fechar"><X size={20}/></button></div>
      <div className="mt-6 space-y-4"><p>Escolha o formato:</p><div className="flex gap-3">{(['csv','json'] as const).map(option=><button key={option} type="button" aria-pressed={format===option} onClick={()=>setFormat(option)} className={`rounded border px-4 py-2 ${format===option?'border-blue-600 bg-blue-50 text-blue-900':''}`}>{option.toUpperCase()}</button>)}</div>
        <p className="text-sm text-gray-600">PDF, Excel e HTML estão temporariamente indisponíveis enquanto a geração segura desses formatos é implementada.</p>
        <p className="text-sm text-gray-600">Serão exportados {data.length} registros. CSV inclui cabeçalhos; valores com aparência de fórmula são neutralizados.</p>
        <p className="text-sm text-gray-600">Nome: {filename}.{format}</p></div>
      <div className="mt-6 flex justify-end gap-3"><button onClick={onClose} className="rounded border px-4 py-2">Cancelar</button><button onClick={handleExport} disabled={!data.length} className="flex items-center gap-2 rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"><Download size={16}/>Exportar</button></div>
    </div>
  </div>;
};
