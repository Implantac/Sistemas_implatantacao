import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { microAutomationApi } from '../api/microAutomationApi';

const LOGS_KEY = 'micro-automation-logs';

export function useMicroAutomationLogs(limit = 50) {
  return useQuery({
    queryKey: [LOGS_KEY, limit],
    queryFn: () => microAutomationApi.getLogs(limit),
    staleTime: 2 * 60 * 1000,
  });
}

export function useCheckInactiveClients() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (inactiveDaysThreshold?: number) =>
      microAutomationApi.checkInactiveClients(inactiveDaysThreshold),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [LOGS_KEY] });
    },
  });
}

