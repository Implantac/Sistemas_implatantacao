import { query } from './database';

function toCsv(rows: any[], columns: string[]) {
  const header = columns.join(',');
  const lines = rows.map(r => columns.map(c => {
    const v = r[c] == null ? '' : String(r[c]).replace(/"/g, '""');
    return `"${v}"`;
  }).join(','));
  return [header, ...lines].join('\n');
}

export async function generateVisitsCsv(filters: { companyId?: string | null } = {}) {
  const params: any[] = [];
  let sql = `SELECT id, title, company_id, scheduled_date, status, priority FROM visits`;

  if (filters.companyId) {
    sql += ` WHERE company_id = $1`;
    params.push(filters.companyId);
  }

  const { rows } = await query(sql, params);
  const csv = toCsv(rows, ['id', 'title', 'company_id', 'scheduled_date', 'status', 'priority']);
  return Buffer.from(csv, 'utf8');
}

// Gancho provisório para executar relatórios agendados: gera resumo e retorna metadados
export async function runScheduledReports() {
  try {
    // Exemplo: gera CSVs de visitas por empresa (não faz nada se não houver empresas)
    const { rows: companies } = await query('SELECT id FROM companies');
    const results: { companyId: string; size: number }[] = [];
    for (const c of companies) {
      const buf = await generateVisitsCsv({ companyId: c.id });
      // Em uma implementação real, este buffer seria enviado ao storage ou anexado ao registro do relatório
      results.push({ companyId: c.id, size: buf.length });
    }

    return { reports: results };
  } catch (err) {
    console.error('reportGenerator.runScheduledReports error', err);
    throw err;
  }
}

export default { generateVisitsCsv, runScheduledReports };
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { Visit, VisitReportConfig } from '../types';
import { format, parseISO } from 'date-fns';
import {
  ReportStats,
  calculateReportStats,
  visitsToCalendarEvents,
  filterVisitsForReport,
  groupVisitsForReport
} from './visitReportUtils';

declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: unknown) => jsPDF;
  }
}

export interface ReportData {
  visits: Visit[];
  dateRange: {
    start: string;
    end: string;
  };
  filters: VisitReportConfig['filters'];
  generatedAt: string;
  generatedBy: string;
}

/**
 * Gera relatório em PDF
 */
export async function generatePDFReport(data: ReportData): Promise<Blob> {
  const { visits, dateRange, generatedAt, generatedBy } = data;
  const stats = calculateReportStats(visits);

  const PdfCtor = jsPDF as unknown as { new (): jsPDF; (): jsPDF };
  const doc = (() => {
    try {
      return new PdfCtor();
    } catch {
      return PdfCtor();
    }
  })();

  // Título
  doc.setFontSize?.(20);
  doc.text('Relatório de Visitas', 20, 20);

  // Informações do relatório
  doc.setFontSize?.(10);
  doc.text(`Período: ${format(parseISO(dateRange.start), 'dd/MM/yyyy')} - ${format(parseISO(dateRange.end), 'dd/MM/yyyy')}`, 20, 35);
  doc.text(`Gerado em: ${format(parseISO(generatedAt), 'dd/MM/yyyy HH:mm')}`, 20, 42);
  doc.text(`Gerado por: ${generatedBy}`, 20, 49);

  // Estatísticas
  doc.setFontSize?.(14);
  doc.text('Estatísticas Gerais', 20, 65);

  doc.setFontSize?.(10);
  const yPos = 75;
  doc.text(`Total de Visitas: ${stats.totalVisits}`, 20, yPos);
  doc.text(`Visitas Concluídas: ${stats.completedVisits}`, 20, yPos + 7);
  doc.text(`Visitas Pendentes: ${stats.pendingVisits}`, 20, yPos + 14);
  doc.text(`Visitas Canceladas: ${stats.cancelledVisits}`, 20, yPos + 21);
  doc.text(`Duração Total: ${Math.round(stats.totalDuration)} min`, 20, yPos + 28);
  doc.text(`Duração Média: ${Math.round(stats.averageDuration)} min`, 20, yPos + 35);

  // Tabela de visitas
  const tableData = visits.map(visit => [
    format(parseISO(visit.scheduledDate), 'dd/MM/yyyy HH:mm'),
    visit.title,
    visit.clientName,
    visit.address,
    visit.status,
    visit.priority,
    `${visit.duration} min`,
    visit.assignedTo?.name || 'Não atribuído'
  ]);

  doc.autoTable({
    head: [['Data/Hora', 'Título', 'Cliente', 'Endereço', 'Status', 'Prioridade', 'Duração', 'Responsável']],
    body: tableData,
    startY: yPos + 50,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [41, 128, 185] },
    alternateRowStyles: { fillColor: [245, 245, 245] }
  });

  return doc.output('blob');
}

/**
 * Gera relatório em Excel
 */
export async function generateExcelReport(data: ReportData): Promise<Blob> {
  const { visits } = data;
  const stats = calculateReportStats(visits);

  const workbook = new ExcelJS.Workbook();

  const visitsSheet = workbook.addWorksheet('Visitas');
  visitsSheet.columns = [
    { header: 'Data/Hora', key: 'dataHora', width: 20 },
    { header: 'Título', key: 'titulo', width: 30 },
    { header: 'Cliente', key: 'cliente', width: 30 },
    { header: 'Contato', key: 'contato', width: 20 },
    { header: 'Endereço', key: 'endereco', width: 40 },
    { header: 'Status', key: 'status', width: 15 },
    { header: 'Prioridade', key: 'prioridade', width: 15 },
    { header: 'Duração (min)', key: 'duracaoMin', width: 15 },
    { header: 'Responsável', key: 'responsavel', width: 25 },
    { header: 'Notas', key: 'notas', width: 40 },
    { header: 'Latitude', key: 'latitude', width: 15 },
    { header: 'Longitude', key: 'longitude', width: 15 },
    { header: 'Endereço Formatado', key: 'enderecoFormatado', width: 45 }
  ];

  visitsSheet.addRows(visits.map(visit => ({
    dataHora: format(parseISO(visit.scheduledDate), 'dd/MM/yyyy HH:mm'),
    titulo: visit.title,
    cliente: visit.clientName,
    contato: visit.clientContact || '',
    endereco: visit.address,
    status: visit.status,
    prioridade: visit.priority,
    duracaoMin: visit.duration,
    responsavel: visit.assignedTo?.name || 'Não atribuído',
    notas: visit.notes || '',
    latitude: visit.location?.lat || '',
    longitude: visit.location?.lng || '',
    enderecoFormatado: visit.location?.formattedAddress || ''
  })));

  const statsSheet = workbook.addWorksheet('Estatísticas');
  statsSheet.columns = [
    { header: 'Métrica', key: 'metrica', width: 30 },
    { header: 'Valor', key: 'valor', width: 20 }
  ];
  statsSheet.addRows([
    { metrica: 'Total de Visitas', valor: stats.totalVisits },
    { metrica: 'Visitas Concluídas', valor: stats.completedVisits },
    { metrica: 'Visitas Pendentes', valor: stats.pendingVisits },
    { metrica: 'Visitas Canceladas', valor: stats.cancelledVisits },
    { metrica: 'Duração Total (min)', valor: stats.totalDuration },
    { metrica: 'Duração Média (min)', valor: stats.averageDuration }
  ]);

  const excelBuffer = await workbook.xlsx.writeBuffer();
  return new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/**
 * Gera relatório em CSV
 */
export async function generateCSVReport(data: ReportData): Promise<Blob> {
  const { visits } = data;

  const csvData = visits.map(visit => ({
    data_hora: format(parseISO(visit.scheduledDate), 'yyyy-MM-dd HH:mm'),
    titulo: visit.title,
    cliente: visit.clientName,
    contato: visit.clientContact || '',
    endereco: visit.address,
    status: visit.status,
    prioridade: visit.priority,
    duracao_min: visit.duration,
    responsavel: visit.assignedTo?.name || 'Não atribuído',
    notas: visit.notes || '',
    latitude: visit.location?.lat || '',
    longitude: visit.location?.lng || '',
    endereco_formatado: visit.location?.formattedAddress || ''
  }));

  const csv = toCsv(csvData, [
    'data_hora',
    'titulo',
    'cliente',
    'contato',
    'endereco',
    'status',
    'prioridade',
    'duracao_min',
    'responsavel',
    'notas',
    'latitude',
    'longitude',
    'endereco_formatado'
  ]);

  return new Blob([csv], { type: 'text/csv;charset=utf-8;' });
}

/**
 * Gera relatório completo baseado na configuração
 */
export async function generateReport(config: VisitReportConfig, visits: Visit[], generatedBy: string): Promise<Blob> {
  // Filtrar visitas
  const filteredVisits = filterVisitsForReport(visits, config);

  // Preparar dados do relatório
  const reportData: ReportData = {
    visits: filteredVisits,
    dateRange: config.dateRange,
    filters: config.filters,
    generatedAt: new Date().toISOString(),
    generatedBy
  };

  // Gerar arquivo baseado no formato
  switch (config.format) {
    case 'pdf':
      return generatePDFReport(reportData);
    case 'excel':
      return generateExcelReport(reportData);
    case 'csv':
      return generateCSVReport(reportData);
    default:
      throw new Error(`Formato não suportado: ${config.format}`);
  }
}

export {
  calculateReportStats,
  visitsToCalendarEvents,
  filterVisitsForReport,
  groupVisitsForReport
};
