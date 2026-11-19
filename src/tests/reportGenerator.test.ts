import { describe, it, expect, vi } from 'vitest';
import {
  generatePDFReport,
  generateExcelReport,
  generateCSVReport,
  calculateReportStats,
  filterVisitsForReport,
  groupVisitsForReport,
  visitsToCalendarEvents
} from '../lib/reportGenerator';
import { Visit, VisitReportConfig } from '../types';

// Mock do jsPDF
vi.mock('jspdf', () => ({
  default: vi.fn(function MockJsPDF() {
    return {
      text: vi.fn(function mockText() {}),
      autoTable: vi.fn(function mockAutoTable() {}),
      output: vi.fn(function mockOutput() {
        return new Blob();
      })
    };
  })
}));

// Mock do ExcelJS
vi.mock('exceljs', () => ({
  default: {
    Workbook: class MockWorkbook {
      addWorksheet() {
        return { columns: [], addRows: vi.fn() };
      }

      xlsx = {
        writeBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(0))
      };
    }
  }
}));

describe('Report Generator', () => {
  const mockVisits: Visit[] = [
    {
      id: '1',
      title: 'Visita 1',
      description: 'Descrição 1',
      companyId: 'comp1',
      projectId: 'proj1',
      clientName: 'Cliente 1',
      clientContact: '123456789',
      address: 'Endereço 1',
      scheduledDate: '2024-01-15T10:00:00Z',
      duration: 60,
      status: 'completed',
      priority: 'high',
      assignedTo: { id: 'user1', name: 'Usuário 1', email: 'user1@test.com', role: 'consultant', companyId: 'comp1', permissions: [], isActive: true, createdAt: '', updatedAt: '' },
      createdBy: { id: 'user2', name: 'Usuário 2', email: 'user2@test.com', role: 'project_manager', companyId: 'comp1', permissions: [], isActive: true, createdAt: '', updatedAt: '' },
      notes: 'Notas 1',
      checklist: [],
      attachments: [],
      location: { lat: -23.5, lng: -46.6, formattedAddress: 'São Paulo, SP' },
      reminderSent: false,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    },
    {
      id: '2',
      title: 'Visita 2',
      description: 'Descrição 2',
      companyId: 'comp1',
      projectId: 'proj1',
      clientName: 'Cliente 2',
      clientContact: '987654321',
      address: 'Endereço 2',
      scheduledDate: '2024-01-16T14:00:00Z',
      duration: 120,
      status: 'scheduled',
      priority: 'medium',
      assignedTo: { id: 'user1', name: 'Usuário 1', email: 'user1@test.com', role: 'consultant', companyId: 'comp1', permissions: [], isActive: true, createdAt: '', updatedAt: '' },
      createdBy: { id: 'user2', name: 'Usuário 2', email: 'user2@test.com', role: 'project_manager', companyId: 'comp1', permissions: [], isActive: true, createdAt: '', updatedAt: '' },
      notes: 'Notas 2',
      checklist: [],
      attachments: [],
      location: { lat: -22.9, lng: -43.2, formattedAddress: 'Rio de Janeiro, RJ' },
      reminderSent: false,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    }
  ];

  describe('calculateReportStats', () => {
    it('should calculate correct statistics', () => {
      const stats = calculateReportStats(mockVisits);

      expect(stats.totalVisits).toBe(2);
      expect(stats.completedVisits).toBe(1);
      expect(stats.pendingVisits).toBe(1);
      expect(stats.cancelledVisits).toBe(0);
      expect(stats.totalDuration).toBe(180);
      expect(stats.averageDuration).toBe(90);
      expect(stats.visitsByStatus.completed).toBe(1);
      expect(stats.visitsByStatus.scheduled).toBe(1);
      expect(stats.visitsByPriority.high).toBe(1);
      expect(stats.visitsByPriority.medium).toBe(1);
    });
  });

  describe('filterVisitsForReport', () => {
    it('should filter by status', () => {
      const config: VisitReportConfig = {
        title: 'Filtro por status',
        dateRange: { start: '2024-01-01', end: '2024-12-31' },
        filters: { status: ['completed'] },
        includeFields: { basicInfo: true, checklist: false, attachments: false, comments: false, history: false, location: false },
        format: 'pdf' as const
      };

      const filtered = filterVisitsForReport(mockVisits, config);
      expect(filtered.length).toBe(1);
      expect(filtered[0].status).toBe('completed');
    });

    it('should filter by priority', () => {
      const config: VisitReportConfig = {
        title: 'Filtro por prioridade',
        dateRange: { start: '2024-01-01', end: '2024-12-31' },
        filters: { priority: ['high'] },
        includeFields: { basicInfo: true, checklist: false, attachments: false, comments: false, history: false, location: false },
        format: 'pdf' as const
      };

      const filtered = filterVisitsForReport(mockVisits, config);
      expect(filtered.length).toBe(1);
      expect(filtered[0].priority).toBe('high');
    });

    it('should filter by date range', () => {
      const config: VisitReportConfig = {
        title: 'Filtro por data',
        dateRange: { start: '2024-01-16', end: '2024-01-16' },
        filters: {},
        includeFields: { basicInfo: true, checklist: false, attachments: false, comments: false, history: false, location: false },
        format: 'pdf' as const
      };

      const filtered = filterVisitsForReport(mockVisits, config);
      expect(filtered.length).toBe(1);
      expect(filtered[0].scheduledDate.startsWith('2024-01-16')).toBe(true);
    });
  });

  describe('groupVisitsForReport', () => {
    it('should group by status', () => {
      const grouped = groupVisitsForReport(mockVisits, 'status');

      expect(Object.keys(grouped)).toHaveLength(2);
      expect(grouped.completed).toHaveLength(1);
      expect(grouped.scheduled).toHaveLength(1);
    });

    it('should group by priority', () => {
      const grouped = groupVisitsForReport(mockVisits, 'priority');

      expect(Object.keys(grouped)).toHaveLength(2);
      expect(grouped.high).toHaveLength(1);
      expect(grouped.medium).toHaveLength(1);
    });

    it('should return single group when no grouping', () => {
      const grouped = groupVisitsForReport(mockVisits);

      expect(Object.keys(grouped)).toHaveLength(1);
      expect(grouped['Todas']).toHaveLength(2);
    });
  });

  describe('visitsToCalendarEvents', () => {
    it('should convert visits to calendar events', () => {
      const events = visitsToCalendarEvents(mockVisits);

      expect(events).toHaveLength(2);
      expect(events[0].id).toBe('1');
      expect(events[0].title).toBe('Visita 1');
      expect(events[0].resource).toBe(mockVisits[0]);
      expect(events[0].allDay).toBe(false);
    });
  });

  describe('generatePDFReport', () => {
    it('should generate PDF blob', async () => {
      const data = {
        visits: mockVisits,
        dateRange: { start: '2024-01-01', end: '2024-01-31' },
        filters: {},
        generatedAt: '2024-01-15T10:00:00Z',
        generatedBy: 'Test User'
      };

      const result = await generatePDFReport(data);

      expect(result).toBeInstanceOf(Blob);
    });
  });

  describe('generateExcelReport', () => {
    it('should generate Excel blob', async () => {
      const data = {
        visits: mockVisits,
        dateRange: { start: '2024-01-01', end: '2024-01-31' },
        filters: {},
        generatedAt: '2024-01-15T10:00:00Z',
        generatedBy: 'Test User'
      };

      const result = await generateExcelReport(data);

      expect(result).toBeInstanceOf(Blob);
    });
  });

  describe('generateCSVReport', () => {
    it('should generate CSV blob', async () => {
      const data = {
        visits: mockVisits,
        dateRange: { start: '2024-01-01', end: '2024-01-31' },
        filters: {},
        generatedAt: '2024-01-15T10:00:00Z',
        generatedBy: 'Test User'
      };

      const result = await generateCSVReport(data);

      expect(result).toBeInstanceOf(Blob);
    });
  });
});
