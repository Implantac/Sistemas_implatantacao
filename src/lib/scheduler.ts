let intervalId: NodeJS.Timeout | null = null;
const jobStatus: Record<string, { lastRunAt?: string; success?: boolean; error?: string | null }> = {};

import notificationService from '../services/notificationService';
import reportGenerator from './reportGenerator';

const runJob = async (jobName: 'reminders' | 'reports') => {
  try {
    if (jobName === 'reminders') {
      const reminders = await notificationService.checkAndSendReminders();
      console.log(`[scheduler] reminders sent: ${reminders.sent}`);
    } else {
      const reports = await reportGenerator.runScheduledReports();
      console.log('[scheduler] reports generated:', reports);
    }

    jobStatus[jobName] = {
      lastRunAt: new Date().toISOString(),
      success: true,
      error: null,
    };
    return true;
  } catch (error) {
    jobStatus[jobName] = {
      lastRunAt: new Date().toISOString(),
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido do agendador',
    };
    throw error;
  }
};

export function startScheduler() {
  if (intervalId) return;

  // Executa a cada 15 minutos
  intervalId = setInterval(async () => {
    try {
      console.log('[scheduler] tick - running scheduled jobs');

      // 1) Lembretes
      try {
        await runJob('reminders');
      } catch (rerr) {
        console.warn('[scheduler] reminders job failed', rerr);
      }

      // 2) Relatórios
      try {
        await runJob('reports');
      } catch (perr) {
        console.warn('[scheduler] reports job failed', perr);
      }

    } catch (err) {
      console.error('[scheduler] job error', err);
    }
  }, 15 * 60 * 1000);

  console.log('[scheduler] started');
}

export function stopScheduler() {
  if (!intervalId) return;
  clearInterval(intervalId);
  intervalId = null;
  console.log('[scheduler] stopped');
}

export const schedulerService = {
  async triggerJob(jobName: string) {
    if (jobName !== 'reminders' && jobName !== 'reports') {
      return false;
    }

    await runJob(jobName);
    return true;
  },
  getJobStatus() {
    return {
      running: intervalId !== null,
      jobs: jobStatus,
    };
  },
};

export default { startScheduler, stopScheduler, schedulerService };
