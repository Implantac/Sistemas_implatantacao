import { apiFetch } from './client';
import type { ExecutiveRadarData, ProjectRadarSnapshot } from '../types/radar';

export async function getExecutiveRadar(): Promise<ExecutiveRadarData> {
  return apiFetch<ExecutiveRadarData>('/api/radar/executive');
}

export async function getProjectRadarSnapshot(projectId: string): Promise<ProjectRadarSnapshot> {
  return apiFetch<ProjectRadarSnapshot>(`/api/radar/projects/${projectId}`);
}

