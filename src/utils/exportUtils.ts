import { formatCurrency } from './formatters';
import { safeCsv } from './safeCsv';

export const exportToCSV = (data: any[], filename: string) => {
  if (!data.length) throw new Error('Não há registros para exportar.');
  const headers = Object.keys(data[0]);
  const content = safeCsv([headers, ...data.map(row => headers.map(header => row[header]))]);
  download(new Blob([content], {type:'text/csv;charset=utf-8;'}), `${filename}.csv`);
};

function download(blob: Blob, filename: string) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = filename;
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  try { link.click(); } finally { link.remove(); setTimeout(() => URL.revokeObjectURL(url), 0); }
}

// The former helpers generated plain text disguised as XLS/PDF and unescaped HTML.
// Refuse these formats until genuine, safe generation is implemented.
export const exportToExcel = (_data: any[], _filename: string): never => { throw new Error('Exportação Excel indisponível.'); };
export const exportToPDF = (_data: any[], _filename: string): never => { throw new Error('Exportação PDF indisponível.'); };
export const exportToHTML = (_data: any[], _filename: string, _title = 'Relatório'): never => { throw new Error('Exportação HTML indisponível.'); };

export const exportToJSON = (data: any[], filename: string) => {
  if (!data.length) throw new Error('Não há registros para exportar.');
  download(new Blob([JSON.stringify(data, null, 2)], {type:'application/json;charset=utf-8;'}), `${filename}.json`);
};

export const formatDataForExport = (data: any[], type: 'csv' | 'excel' | 'pdf' | 'json' | 'html') => {
  return data.map(item => {
    const formatted: any = {};

    Object.keys(item).forEach(key => {
      let value = item[key];

      if (type === 'json') {
        formatted[key] = value;
        return;
      }

      // Format dates
      if (value instanceof Date) {
        value = value.toLocaleDateString('pt-BR');
      } else if (typeof value === 'string' && value.match(/^\d{4}-\d{2}-\d{2}/)) {
        value = new Date(value).toLocaleDateString('pt-BR');
      }

      // Format currency
      if (key.includes('budget') || key.includes('spent') || key.includes('value')) {
        if (typeof value === 'number' || typeof value === 'string') {
          value = formatCurrency(value);
        }
      }

      // Format percentages
      if (key.includes('progress') || key.includes('utilization')) {
        if (typeof value === 'number') {
          value = `${value}%`;
        }
      }

      formatted[key] = value;
    });

    return formatted;
  });
};

