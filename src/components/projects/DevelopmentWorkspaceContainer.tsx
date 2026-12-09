import React, { useEffect, useState } from 'react';
import type { ProjectExecutionWorkspace } from '../../types';
import { api } from '../../services/api';
import { useTenantContext } from '../../hooks/useTenantContext';
import { ProjectDevelopmentWorkspaceTabs } from './ProjectDevelopmentWorkspaceTabs';

interface DevelopmentWorkspaceContainerProps {
  projectId: string;
}

/**
 * Container para o Módulo 3 (Desenvolvimento).
 * Carrega o workspace operacional e o injeta nas abas MVP (backlog/sprints/dev fires/roadmap).
 */
export const DevelopmentWorkspaceContainer: React.FC<DevelopmentWorkspaceContainerProps> = ({ projectId }) => {
  const { organizationId } = useTenantContext();
  const [workspace, setWorkspace] = useState<ProjectExecutionWorkspace | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await api.platform.getProjectWorkspace(projectId);
        setWorkspace(data);
      } catch (error) {
        console.error('Error loading development workspace:', error);
        setWorkspace(null);
      } finally {
        setLoading(false);
      }
    };

    if (!projectId) return;
    void load();
  }, [projectId]);

  if (loading || !workspace) {
    return (
      <div className="py-4">
        <div className="min-h-[120px] rounded-2xl border border-gray-200/70 bg-white/60 p-6 text-sm text-gray-500 dark:border-gray-700/50 dark:bg-gray-800/40 dark:text-gray-400">
          Carregando módulo de desenvolvimento...
        </div>
      </div>
    );
  }

  // MVP: por enquanto as abas usam o workspace operacional como fonte de verdade.
  return (
    <ProjectDevelopmentWorkspaceTabs
      workspace={workspace}
      activePhaseId={'all'}
      onRequestFocusPhase={() => {
        // MVP: no próximo ciclo vamos acoplar callbacks para sincronizar foco com o workspace view.
        // (por exemplo: setFocusedPhaseId no ProjectExecutionWorkspaceView)
      }}
    />
  );
};

