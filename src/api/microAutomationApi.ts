import { apiFetch } from './client';
import type { MicroAutomationLog } from '../services/MicroAutomationService';

export interface InactiveClientCheckResult {
  checked: number;
  followUpsCreated: number;
}

export const microAutomationApi = {
  getLogs: (limit = 50) =>
    apiFetch<MicroAutomationLog[]>(`/api/micro-automation/logs?limit=${limit}`),

  checkInactiveClients: (inactiveDaysThreshold?: number) =>
    apiFetch<InactiveClientCheckResult>('/api/micro-automation/check-inactive-clients', {
      method: 'POST',
      body: JSON.stringify({ inactiveDaysThreshold }),
    }),
};

