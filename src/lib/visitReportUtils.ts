import { format, parseISO } from 'date-fns';
import { Visit, VisitReportConfig, CalendarEvent } from '../types';

export interface ReportStats {
  totalVisits: number;
  completedVisits: number;
  pendingVisits: number;
  cancelledVisits: number;
  totalDuration: number;
  averageDuration: number;
  visitsByStatus: { [key: string]: number };
  visitsByPriority: { [key: string]: number };
  visitsByMonth: { [key: string]: number };
}

export function calculateReportStats(visits: Visit[]): ReportStats {
  const totalVisits = visits.length;
  const completedVisits = visits.filter(v => v.status === 'completed').length;
  const pendingVisits = visits.filter(v => v.status === 'scheduled' || v.status === 'confirmed').length;
  const cancelledVisits = visits.filter(v => v.status === 'cancelled').length;

  const totalDuration = visits.reduce((sum, v) => sum + (v.duration || 0), 0);
  const averageDuration = totalVisits > 0 ? totalDuration / totalVisits : 0;

  const visitsByStatus = visits.reduce((acc, v) => {
    acc[v.status] = (acc[v.status] || 0) + 1;
    return acc;
  }, {} as { [key: string]: number });

  const visitsByPriority = visits.reduce((acc, v) => {
    acc[v.priority] = (acc[v.priority] || 0) + 1;
    return acc;
  }, {} as { [key: string]: number });

  const visitsByMonth = visits.reduce((acc, v) => {
    const month = format(parseISO(v.scheduledDate), 'yyyy-MM');
    acc[month] = (acc[month] || 0) + 1;
    return acc;
  }, {} as { [key: string]: number });

  return {
    totalVisits,
    completedVisits,
    pendingVisits,
    cancelledVisits,
    totalDuration,
    averageDuration,
    visitsByStatus,
    visitsByPriority,
    visitsByMonth
  };
}

export function visitsToCalendarEvents(visits: Visit[]): CalendarEvent[] {
  return visits.map(visit => {
    const startDate = parseISO(visit.scheduledDate);
    const endDate = new Date(startDate.getTime() + (visit.duration || 60) * 60000);

    return {
      id: visit.id,
      title: visit.title,
      start: startDate,
      end: endDate,
      resource: visit,
      allDay: false
    };
  });
}

export function filterVisitsForReport(visits: Visit[], config: VisitReportConfig): Visit[] {
  return visits.filter(visit => {
    if (config.filters.status && config.filters.status.length > 0) {
      if (!config.filters.status.includes(visit.status)) return false;
    }

    if (config.filters.priority && config.filters.priority.length > 0) {
      if (!config.filters.priority.includes(visit.priority)) return false;
    }

    if (config.filters.assignedTo && config.filters.assignedTo.length > 0) {
      if (!visit.assignedTo || !config.filters.assignedTo.includes(visit.assignedTo.id)) return false;
    }

    if (config.filters.companyId && visit.companyId !== config.filters.companyId) {
      return false;
    }

    if (config.filters.projectId && visit.projectId !== config.filters.projectId) {
      return false;
    }

    const visitDate = parseISO(visit.scheduledDate);
    const startDate = parseISO(config.dateRange.start);
    const endDate = parseISO(config.dateRange.end);
    endDate.setHours(23, 59, 59, 999);

    if (visitDate < startDate || visitDate > endDate) {
      return false;
    }

    return true;
  });
}

export function groupVisitsForReport(visits: Visit[], groupBy?: string): { [key: string]: Visit[] } {
  if (!groupBy) return { 'Todas': visits };

  return visits.reduce((groups, visit) => {
    let key: string;

    switch (groupBy) {
      case 'status':
        key = visit.status;
        break;
      case 'priority':
        key = visit.priority;
        break;
      case 'assignee':
        key = visit.assignedTo?.name || 'Não atribuído';
        break;
      case 'date':
        key = format(parseISO(visit.scheduledDate), 'yyyy-MM-dd');
        break;
      default:
        key = 'Todas';
    }

    if (!groups[key]) groups[key] = [];
    groups[key].push(visit);

    return groups;
  }, {} as { [key: string]: Visit[] });
}
