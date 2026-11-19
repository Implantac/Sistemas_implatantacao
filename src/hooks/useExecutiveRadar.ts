import { useApiQuery } from './useApiQuery';
import { getExecutiveRadar, getProjectRadarSnapshot } from '../api/radarApi';
import type { ExecutiveRadarData, ProjectRadarSnapshot } from '../types/radar';

export function useExecutiveRadar() {
  return useApiQuery<ExecutiveRadarData>(['radar', 'executive'], getExecutiveRadar, {
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 5 * 60 * 1000,
  });
}

export function useProjectRadarSnapshot(projectId: string | undefined) {
  return useApiQuery<ProjectRadarSnapshot>(
    ['radar', 'project', projectId],
    () => {
      if (!projectId) throw new Error('projectId is required');
      return getProjectRadarSnapshot(projectId);
    },
    {
      enabled: !!projectId,
      staleTime: 5 * 60 * 1000,
    }
  );
}

