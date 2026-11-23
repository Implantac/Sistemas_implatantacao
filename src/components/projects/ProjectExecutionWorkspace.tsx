import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarClock, CheckCircle2, ClipboardList, History, Layers3, ListTodo, MessageSquareText, PencilLine, Rocket } from 'lucide-react';
import type { ProjectExecutionWorkspace, ProjectWorkspacePreferences } from '../../types';
import { api } from '../../services/api';
import { Card } from '../common/Card';
import { ProgressBar } from '../common/ProgressBar';
import { StatusBadge } from '../common/StatusBadge';
import { useTenantContext } from '../../hooks/useTenantContext';

// A training date is a calendar day, not a UTC instant. Avoid shifting it in local time.
const formatTrainingDay = (value: unknown): string => {
  const date = String(value ?? '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.split('-').reverse().join('/') : 'Data não disponível';
};

interface ProjectExecutionWorkspaceProps {
  projectId: string;
  initialFocusedPhaseId?: string;
}

export const ProjectExecutionWorkspaceView: React.FC<ProjectExecutionWorkspaceProps> = ({ projectId, initialFocusedPhaseId }) => {
  const { organizationId } = useTenantContext();
  const [workspace, setWorkspace] = useState<ProjectExecutionWorkspace | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyChecklistId, setBusyChecklistId] = useState<string | null>(null);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [assignees, setAssignees] = useState<Array<{id:string;name:string}>>([]);
  const [assigneeError, setAssigneeError] = useState<string | null>(null);
  const [assigneesLoading, setAssigneesLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [commentPhaseId, setCommentPhaseId] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [quickTaskDrafts, setQuickTaskDrafts] = useState<Record<string, string>>({});
  const [creatingTaskColumnId, setCreatingTaskColumnId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskDrafts, setTaskDrafts] = useState<Record<string, { title: string; description: string }>>({});
  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'in_progress' | 'blocked' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'low' | 'medium' | 'high' | 'critical'>('all');
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [focusedPhaseId, setFocusedPhaseId] = useState<string | 'all'>('all');
  const [quickChecklistDrafts, setQuickChecklistDrafts] = useState<Record<string, string>>({});
  const [creatingChecklistPhaseId, setCreatingChecklistPhaseId] = useState<string | null>(null);
  const [quickTrainingDrafts, setQuickTrainingDrafts] = useState<Record<string, { moduleName: string; trainingDate: string }>>({});
  const [creatingTrainingPhaseId, setCreatingTrainingPhaseId] = useState<string | null>(null);
  const creatingTrainingRef = useRef(false);
  const [phaseError, setPhaseError] = useState<string | null>(null);
  const [reopenPhaseId, setReopenPhaseId] = useState<string | null>(null);
  const [reopenReason, setReopenReason] = useState('');
  const [reopening, setReopening] = useState(false);
  const [promotingPhaseId, setPromotingPhaseId] = useState<string | null>(null);
  const [newPhaseDraft, setNewPhaseDraft] = useState({ name: '', description: '', targetDate: '' });
  const [creatingPhase, setCreatingPhase] = useState(false);
  const [editingPhaseId, setEditingPhaseId] = useState<string | null>(null);
  const [phaseDrafts, setPhaseDrafts] = useState<Record<string, { name: string; description: string; targetDate: string; status: 'pending' | 'in_progress' | 'completed' | 'blocked' }>>({});
  const [deletingPhaseId, setDeletingPhaseId] = useState<string | null>(null);
  const [editingChecklistId, setEditingChecklistId] = useState<string | null>(null);
  const [checklistDrafts, setChecklistDrafts] = useState<Record<string, { title: string; description: string; projectPhaseId: string; isRequired: boolean }>>({});
  const [deletingChecklistId, setDeletingChecklistId] = useState<string | null>(null);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragSourceColumnId, setDragSourceColumnId] = useState<string | null>(null);
  const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);
  const [dragOverTaskId, setDragOverTaskId] = useState<string | null>(null);

  const loadWorkspace = async () => {
    try {
      setLoading(true);
      const data = await api.platform.getProjectWorkspace(projectId);
      setWorkspace(data);
    } catch (error) {
      console.error('Error loading project workspace:', error);
      setWorkspace(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, [projectId]);

  useEffect(() => {
    let live=true; setAssignees([]); setAssigneeError(null); setAssigneesLoading(true);
    api.platform.getProjectTaskAssignees(projectId).then(items => {if(live) setAssignees(items);})
      .catch(error => {if(live) setAssigneeError(error instanceof Error ? error.message : 'Não foi possível carregar responsáveis.');})
      .finally(() => {if(live) setAssigneesLoading(false);});
    return () => {live=false;};
  },[projectId]);

  useEffect(() => {
    if (initialFocusedPhaseId) {
      setFocusedPhaseId(initialFocusedPhaseId);
    }
  }, [initialFocusedPhaseId, projectId]);

  useEffect(() => {
    const loadWorkspacePreferences = async () => {
      if (!organizationId) {
        setFocusedPhaseId(initialFocusedPhaseId || 'all');
        setPreferencesLoaded(true);
        return;
      }

      try {
        const preferences = await api.platform.getProjectWorkspacePreferences(organizationId, projectId);
        setFocusedPhaseId(initialFocusedPhaseId || preferences.focusedPhaseId || 'all');
        setSearchFilter(preferences.searchFilter || '');
        setStatusFilter(preferences.statusFilter || 'all');
        setPriorityFilter(preferences.priorityFilter || 'all');
        setOnlyOverdue(Boolean(preferences.onlyOverdue));
      } catch (error) {
        console.error('Error loading project workspace preferences:', error);
        setFocusedPhaseId(initialFocusedPhaseId || 'all');
      } finally {
        setPreferencesLoaded(true);
      }
    };

    setPreferencesLoaded(false);
    void loadWorkspacePreferences();
  }, [initialFocusedPhaseId, organizationId, projectId]);

  useEffect(() => {
    if (!preferencesLoaded || !organizationId) {
      return;
    }

    const preferences: ProjectWorkspacePreferences = {
      focusedPhaseId,
      searchFilter,
      statusFilter,
      priorityFilter,
      onlyOverdue,
    };

    const timeoutId = window.setTimeout(() => {
      void api.platform.saveProjectWorkspacePreferences(organizationId, projectId, preferences).catch((error) => {
        console.error('Error saving project workspace preferences:', error);
      });
    }, 250);

    return () => window.clearTimeout(timeoutId);
  }, [
    focusedPhaseId,
    onlyOverdue,
    organizationId,
    preferencesLoaded,
    priorityFilter,
    projectId,
    searchFilter,
    statusFilter,
  ]);

  const tasksByPhase = useMemo(() => {
    const map = new Map<string, ProjectExecutionWorkspace['tasks']>();

    workspace?.tasks.forEach((task) => {
      const key = task.phaseId || 'unassigned';
      const current = map.get(key) || [];
      current.push(task);
      map.set(key, current);
    });

    map.forEach((tasks, key) => {
      map.set(
        key,
        [...tasks].sort((left, right) => {
          const orderDelta = (left.taskOrder ?? 0) - (right.taskOrder ?? 0);
          if (orderDelta !== 0) {
            return orderDelta;
          }
          return left.title.localeCompare(right.title);
        })
      );
    });

    return map;
  }, [workspace]);

  const kanbanColumns = useMemo(() => {
    if (!workspace) return [];

    const normalizedSearch = searchFilter.trim().toLowerCase();
    const todayKey = new Date().toISOString().slice(0, 10);
    const filteredTasks = workspace.tasks.filter((task) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        task.title.toLowerCase().includes(normalizedSearch) ||
        (task.description || '').toLowerCase().includes(normalizedSearch);
      const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
      const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;
      const matchesPhase = focusedPhaseId === 'all' || (task.phaseId || 'unassigned') === focusedPhaseId;
      const isOverdue =
        Boolean(task.dueDate) &&
        String(task.dueDate).slice(0, 10) < todayKey &&
        task.status !== 'completed';
      const matchesOverdue = !onlyOverdue || isOverdue;

      return matchesSearch && matchesStatus && matchesPriority && matchesOverdue && matchesPhase;
    });

    const filteredMap = new Map<string, ProjectExecutionWorkspace['tasks']>();
    filteredTasks.forEach((task) => {
      const key = task.phaseId || 'unassigned';
      const current = filteredMap.get(key) || [];
      current.push(task);
      filteredMap.set(key, current);
    });

    return [
      {
        id: 'unassigned',
        title: 'Backlog',
        phaseId: null,
        tasks: filteredMap.get('unassigned') || [],
      },
      ...workspace.phases.map((phase) => ({
        id: phase.id,
        title: `${phase.phaseOrder}. ${phase.name}`,
        phaseId: phase.id,
        tasks: filteredMap.get(phase.id) || [],
      })),
    ];
  }, [workspace, tasksByPhase, searchFilter, statusFilter, priorityFilter, onlyOverdue, focusedPhaseId]);

  const phaseOperationalSummary = useMemo(() => {
    if (!workspace) {
      return [];
    }

    const todayKey = new Date().toISOString().slice(0, 10);

    return workspace.phases.map((phase) => {
      const phaseTasks = tasksByPhase.get(phase.id) || [];
      const phaseChecklist = workspace.checklist.filter((item) => item.projectPhaseId === phase.id);
      const completed = phaseTasks.filter((task) => task.status === 'completed').length;
      const blocked = phaseTasks.filter((task) => task.status === 'blocked').length;
      const overdue = phaseTasks.filter(
        (task) =>
          Boolean(task.dueDate) &&
          String(task.dueDate).slice(0, 10) < todayKey &&
          task.status !== 'completed'
      ).length;
      const phaseTrainings = workspace.trainings.filter((training) => training.projectPhaseId === phase.id);
      const scheduledTrainings = phaseTrainings.filter((training) => training.status === 'scheduled').length;
      const completedTrainings = phaseTrainings.filter((training) => training.status === 'completed').length;
      const completedChecklist = phaseChecklist.filter((item) => item.isCompleted).length;
      const requiredChecklist = phaseChecklist.filter((item) => item.isRequired);
      const readyToAdvance = phaseTasks.every((task) => task.status === 'completed') &&
        requiredChecklist.every((item) => item.isCompleted) &&
        phaseTrainings.every((training) => training.status === 'completed' || training.status === 'cancelled');

      return {
        phase,
        total: phaseTasks.length,
        completed,
        blocked,
        overdue,
        checklistTotal: phaseChecklist.length,
        checklistCompleted: completedChecklist,
        scheduledTrainings,
        completedTrainings,
        readyToAdvance,
      };
    });
  }, [workspace, tasksByPhase]);

  const nextPhaseRecommendation = useMemo(() => {
    const currentReadyPhase = phaseOperationalSummary.find((entry) => entry.readyToAdvance && entry.phase.status === 'completed' && entry.phase.clientApprovalStatus === 'approved' && entry.phase.clientApprovalVerified === true && workspace?.phases.some((phase) => phase.phaseOrder > entry.phase.phaseOrder && phase.status === 'pending'));
    if (!currentReadyPhase) return null;
    const nextPhase = workspace?.phases.filter((phase) => phase.phaseOrder > currentReadyPhase.phase.phaseOrder).sort((a, b) => a.phaseOrder - b.phaseOrder)[0];
    if (!nextPhase || nextPhase.status !== 'pending') return null;
    return {
      current: currentReadyPhase,
      nextPhase: nextPhase || null,
    };
  }, [phaseOperationalSummary, workspace]);

  const executiveTimeline = useMemo(() => {
    if (!workspace) {
      return [];
    }

    return workspace.phases.map((phase) => {
      const phaseHistory = workspace.history.filter((entry) => entry.projectPhaseId === phase.id);
      const promotionEvent = phaseHistory.find((entry) => entry.action === 'phase_promoted');
      const latestEvent = phaseHistory[0];

      return {
        phase,
        startedAt: phase.startDate || null,
        completedAt: phase.completedAt || null,
        promotedAt: promotionEvent?.createdAt || null,
        latestEvent,
      };
    });
  }, [workspace]);

  const visibleChecklist = useMemo(() => {
    if (!workspace) {
      return [];
    }

    if (focusedPhaseId === 'all') {
      return workspace.checklist;
    }

    return workspace.checklist.filter((item) => (item.projectPhaseId || 'unassigned') === focusedPhaseId);
  }, [workspace, focusedPhaseId]);

  const visibleComments = useMemo(() => {
    if (!workspace) {
      return [];
    }

    if (focusedPhaseId === 'all') {
      return workspace.comments;
    }

    return workspace.comments.filter((comment) => (comment.projectPhaseId || 'unassigned') === focusedPhaseId);
  }, [workspace, focusedPhaseId]);

  const visibleTrainings = useMemo(() => {
    if (!workspace) {
      return [];
    }

    if (focusedPhaseId === 'all') {
      return workspace.trainings;
    }

    return workspace.trainings.filter((training) => (training.projectPhaseId || 'unassigned') === focusedPhaseId);
  }, [workspace, focusedPhaseId]);

  const visibleHistory = useMemo(() => {
    if (!workspace) {
      return [];
    }

    if (focusedPhaseId === 'all') {
      return workspace.history;
    }

    return workspace.history.filter((entry) => (entry.projectPhaseId || 'unassigned') === focusedPhaseId);
  }, [workspace, focusedPhaseId]);

  const visiblePhaseDetails = useMemo(() => {
    if (!workspace) {
      return [];
    }

    if (focusedPhaseId === 'all') {
      return workspace.phases;
    }

    return workspace.phases.filter((phase) => phase.id === focusedPhaseId);
  }, [workspace, focusedPhaseId]);

  if (loading) {
    return <div className="py-8 text-sm text-gray-500 dark:text-gray-400">Carregando workspace do projeto...</div>;
  }

  if (!workspace) {
    return <div className="py-8 text-sm text-red-500">Nao foi possível carregar o detalhamento operacional deste projeto.</div>;
  }

  const completedChecklist = workspace.checklist.filter((item) => item.isCompleted).length;

  const handleChecklistToggle = async (checklistItemId: string, isCompleted: boolean) => {
    try {
      setBusyChecklistId(checklistItemId);
      const updatedWorkspace = await api.platform.updateChecklistItem(checklistItemId, { isCompleted: !isCompleted });
      setWorkspace(updatedWorkspace);
    } catch (error) {
      setPhaseError(error instanceof Error ? error.message : 'Nao foi possivel atualizar o item.');
    } finally {
      setBusyChecklistId(null);
    }
  };

  const handleTaskExecutionChange = async (
    taskId: string,
    payload: {
      title?: string;
      description?: string;
      phaseId?: string | null;
      status?: string;
      progress?: number;
      priority?: 'low' | 'medium' | 'high' | 'critical';
      dueDate?: string | null;
      destinationIndex?: number;
      assigneeId?: string | null;
    }
  ) => {
    try {
      setPhaseError(null);
      setBusyTaskId(taskId);
      const updatedWorkspace = await api.platform.updateProjectTaskExecution(taskId, payload);
      setWorkspace(updatedWorkspace);
    } catch (error) {
      setPhaseError(error instanceof Error ? error.message : 'Nao foi possivel atualizar o item.');
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleCommentSubmit = async () => {
    if (!workspace || !organizationId || !commentText.trim()) {
      return;
    }

    try {
      setCommentLoading(true);
      const updatedWorkspace = await api.platform.addProjectComment(workspace.project.id, {
        organizationId,
        projectPhaseId: commentPhaseId || null,
        content: commentText.trim(),
      });
      setWorkspace(updatedWorkspace);
      setCommentText('');
      setCommentPhaseId('');
    } catch (error) {
      setPhaseError(error instanceof Error ? error.message : 'Nao foi possivel registrar o comentario.');
    } finally {
      setCommentLoading(false);
    }
  };

  const handleQuickTaskCreate = async (columnId: string, phaseId: string | null) => {
    if (!workspace) {
      return;
    }

    const title = (quickTaskDrafts[columnId] || '').trim();
    if (!title) {
      return;
    }

    try {
      setCreatingTaskColumnId(columnId);
      const updatedWorkspace = await api.platform.createProjectTask(workspace.project.id, {
        title,
        phaseId,
      });
      setWorkspace(updatedWorkspace);
      setQuickTaskDrafts((current) => ({ ...current, [columnId]: '' }));
    } catch (error) {
      setPhaseError(error instanceof Error ? error.message : 'Nao foi possivel atualizar o item.');
    } finally {
      setCreatingTaskColumnId(null);
    }
  };

  const handlePhaseQuickTask = async (phaseId: string) => {
    const draftKey = `phase-summary-${phaseId}`;
    await handleQuickTaskCreate(draftKey, phaseId);
  };

  const handlePhaseCommentShortcut = (phaseId: string) => {
    setFocusedPhaseId(phaseId);
    setCommentPhaseId(phaseId);
  };

  const handlePhaseQuickChecklist = async (phaseId: string) => {
    if (!workspace) {
      return;
    }

    const title = (quickChecklistDrafts[phaseId] || '').trim();
    if (!title) {
      return;
    }

    try {
      setCreatingChecklistPhaseId(phaseId);
      const updatedWorkspace = await api.platform.createProjectChecklistItem(workspace.project.id, {
        title,
        projectPhaseId: phaseId,
      });
      setWorkspace(updatedWorkspace);
      setQuickChecklistDrafts((current) => ({ ...current, [phaseId]: '' }));
      setFocusedPhaseId(phaseId);
    } catch (error) {
      setPhaseError(error instanceof Error ? error.message : 'Nao foi possivel atualizar o item.');
    } finally {
      setCreatingChecklistPhaseId(null);
    }
  };

  const handlePhaseQuickTraining = async (phaseId: string) => {
    if (!workspace) {
      return;
    }

    const draft = quickTrainingDrafts[phaseId];
    const moduleName = draft?.moduleName?.trim() || '';
    if (!moduleName || !draft?.trainingDate || creatingTrainingRef.current) {
      return;
    }

    creatingTrainingRef.current = true;
    setPhaseError(null);
    try {
      setCreatingTrainingPhaseId(phaseId);
      const updatedWorkspace = await api.platform.createProjectTraining(workspace.project.id, {
        moduleName,
        projectPhaseId: phaseId,
        trainingDate: draft.trainingDate,
      });
      setWorkspace(updatedWorkspace);
      setQuickTrainingDrafts((current) => ({
        ...current,
        [phaseId]: {
          moduleName: '',
          trainingDate: '',
        },
      }));
      setFocusedPhaseId(phaseId);
    } catch (error) {
      setPhaseError(`${error instanceof Error ? error.message : 'Não foi possível confirmar o treinamento.'} Recarregue o projeto e verifique se o registro foi criado antes de tentar novamente.`);
    } finally {
      creatingTrainingRef.current = false;
      setCreatingTrainingPhaseId(null);
    }
  };

  const handleTrainingUpdate = async (
    trainingId: string,
    payload: {
      status?: 'scheduled' | 'completed' | 'cancelled';
      trainingDate?: string | null;
      durationHours?: number;
    }
  ) => {
    try {
      const updatedWorkspace = await api.platform.updateProjectTraining(trainingId, payload);
      setWorkspace(updatedWorkspace);
    } catch (error) {
      setPhaseError(error instanceof Error ? error.message : 'Nao foi possivel atualizar o item.');
    }
  };

  const handlePromotePhase = async (projectPhaseId: string) => {
    try {
      setPhaseError(null);
      setPromotingPhaseId(projectPhaseId);
      const updatedWorkspace = await api.platform.promoteProjectPhase(projectPhaseId);
      setWorkspace(updatedWorkspace);
      setFocusedPhaseId(projectPhaseId);
    } catch (error) {
      setPhaseError(error instanceof Error ? error.message : 'Nao foi possivel avancar a fase.');
    } finally {
      setPromotingPhaseId(null);
    }
  };

  const handleReopenPhase = async (phaseId: string) => {
    if (reopenReason.trim().length < 10) {
      setPhaseError('Informe uma justificativa com pelo menos 10 caracteres.');
      return;
    }
    try {
      setPhaseError(null);
      setReopening(true);
      const updated = await api.platform.reopenProjectPhase(phaseId, reopenReason.trim());
      setWorkspace(updated);
      setReopenPhaseId(null);
      setReopenReason('');
      setFocusedPhaseId(phaseId);
    } catch (error) {
      setPhaseError(error instanceof Error ? error.message : 'Nao foi possivel reabrir a fase.');
    } finally {
      setReopening(false);
    }
  };

  const handleCreatePhase = async () => {
    if (!workspace || !newPhaseDraft.name.trim()) {
      return;
    }

    try {
      setCreatingPhase(true);
      const updatedWorkspace = await api.platform.createProjectPhase(workspace.project.id, {
        name: newPhaseDraft.name.trim(),
        description: newPhaseDraft.description.trim() || undefined,
        targetDate: newPhaseDraft.targetDate || null,
      });
      setWorkspace(updatedWorkspace);
      setNewPhaseDraft({ name: '', description: '', targetDate: '' });
    } catch (error) {
      console.error('Error creating project phase:', error);
    } finally {
      setCreatingPhase(false);
    }
  };

  const startPhaseEdit = (phase: ProjectExecutionWorkspace['phases'][number]) => {
    setEditingPhaseId(phase.id);
    setPhaseDrafts((current) => ({
      ...current,
      [phase.id]: {
        name: phase.name,
        description: phase.description || '',
        targetDate: phase.targetDate ? String(phase.targetDate).slice(0, 10) : '',
        status: phase.status,
      },
    }));
  };

  const handleSavePhase = async (phaseId: string) => {
    const draft = phaseDrafts[phaseId];
    if (!draft?.name.trim()) {
      return;
    }

    try {
      setPhaseError(null);
      const updatedWorkspace = await api.platform.updateProjectPhase(phaseId, {
        name: draft.name.trim(),
        description: draft.description.trim() || null,
        targetDate: draft.targetDate || null,
        status: draft.status,
      });
      setWorkspace(updatedWorkspace);
      setEditingPhaseId(null);
    } catch (error) {
      setPhaseError(error instanceof Error ? error.message : 'Nao foi possivel atualizar a fase.');
    }
  };

  const handleDeletePhase = async (phaseId: string) => {
    try {
      setDeletingPhaseId(phaseId);
      const updatedWorkspace = await api.platform.deleteProjectPhase(phaseId);
      setWorkspace(updatedWorkspace);
      if (focusedPhaseId === phaseId) {
        setFocusedPhaseId('all');
      }
    } catch (error) {
      setPhaseError(error instanceof Error ? error.message : 'Nao foi possivel excluir a fase.');
    } finally {
      setDeletingPhaseId(null);
    }
  };

  const startChecklistEdit = (item: ProjectExecutionWorkspace['checklist'][number]) => {
    setEditingChecklistId(item.id);
    setChecklistDrafts((current) => ({
      ...current,
      [item.id]: {
        title: item.title,
        description: item.description || '',
        projectPhaseId: item.projectPhaseId || '',
        isRequired: item.isRequired,
      },
    }));
  };

  const handleSaveChecklistDetails = async (checklistItemId: string) => {
    const draft = checklistDrafts[checklistItemId];
    if (!draft?.title.trim()) {
      return;
    }

    try {
      const updatedWorkspace = await api.platform.updateChecklistDetails(checklistItemId, {
        title: draft.title.trim(),
        description: draft.description.trim() || null,
        isRequired: draft.isRequired,
        projectPhaseId: draft.projectPhaseId || null,
      });
      setWorkspace(updatedWorkspace);
      setEditingChecklistId(null);
    } catch (error) {
      setPhaseError(error instanceof Error ? error.message : 'Nao foi possivel atualizar o item.');
    }
  };

  const handleDeleteChecklist = async (checklistItemId: string) => {
    try {
      setDeletingChecklistId(checklistItemId);
      const updatedWorkspace = await api.platform.deleteChecklistItem(checklistItemId);
      setWorkspace(updatedWorkspace);
    } catch (error) {
      setPhaseError(error instanceof Error ? error.message : 'Nao foi possivel atualizar o item.');
    } finally {
      setDeletingChecklistId(null);
    }
  };

  const startTaskEdit = (taskId: string, title: string, description?: string) => {
    setEditingTaskId(taskId);
    setTaskDrafts((current) => ({
      ...current,
      [taskId]: {
        title,
        description: description || '',
      },
    }));
  };

  const handleTaskInlineSave = async (taskId: string) => {
    const draft = taskDrafts[taskId];
    if (!draft?.title.trim()) {
      return;
    }

    await handleTaskExecutionChange(taskId, {
      title: draft.title.trim(),
      description: draft.description.trim(),
    });
    setEditingTaskId(null);
  };

  const resetDragState = () => {
    setDraggedTaskId(null);
    setDragSourceColumnId(null);
    setDragOverColumnId(null);
    setDragOverTaskId(null);
  };

  const handleTaskDrop = async (
    taskId: string,
    sourceColumnId: string,
    destinationColumnId: string,
    destinationIndex: number
  ) => {
    resetDragState();

    if (!workspace) {
      return;
    }

    const sourceColumn = kanbanColumns.find((column) => column.id === sourceColumnId);
    const destinationColumn = kanbanColumns.find((column) => column.id === destinationColumnId);
    if (!sourceColumn || !destinationColumn) {
      return;
    }

    const sourceIndex = sourceColumn.tasks.findIndex((task) => task.id === taskId);
    if (sourceIndex === -1) {
      return;
    }

    if (sourceColumnId === destinationColumnId && sourceIndex === destinationIndex) {
      return;
    }

    const task = sourceColumn.tasks[sourceIndex];
    if (!task) {
      return;
    }

    const destinationPhaseId = destinationColumnId === 'unassigned' ? null : destinationColumnId;
    await handleTaskExecutionChange(task.id, {
      phaseId: destinationPhaseId,
      destinationIndex,
    });
  };

  return (
    <div className="space-y-6">
      {phaseError && <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{phaseError}</div>}
      <Card className="border border-gray-200/70 bg-gradient-to-r from-white to-blue-50 dark:border-gray-700 dark:from-gray-800 dark:to-gray-900">
        <div className="grid gap-4 lg:grid-cols-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-accent-700 dark:text-accent-300">Projeto</p>
            <h3 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">{workspace.project.name}</h3>
            <div className="mt-3">
              <StatusBadge status={workspace.project.status} />
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Sistema</p>
            <p className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">{workspace.project.systemName || 'Nao informado'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Go Live</p>
            <p className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
              {workspace.project.forecastDate ? new Date(workspace.project.forecastDate).toLocaleDateString('pt-BR') : 'Nao definido'}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Progresso</p>
            <div className="mt-2">
              <ProgressBar value={workspace.project.progress} />
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-white/90 dark:bg-gray-800/80">
          <div className="flex items-center gap-3">
            <Layers3 className="text-accent-600 dark:text-accent-300" size={20} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Fases</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{workspace.phases.length}</p>
            </div>
          </div>
        </Card>
        <Card className="bg-white/90 dark:bg-gray-800/80">
          <div className="flex items-center gap-3">
            <ListTodo className="text-blue-600 dark:text-blue-300" size={20} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Tarefas</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{workspace.tasks.length}</p>
            </div>
          </div>
        </Card>
        <Card className="bg-white/90 dark:bg-gray-800/80">
          <div className="flex items-center gap-3">
            <ClipboardList className="text-amber-600 dark:text-amber-300" size={20} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Checklist</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {completedChecklist}/{workspace.checklist.length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="bg-white/90 dark:bg-gray-800/80">
          <div className="flex items-center gap-3">
            <Rocket className="text-emerald-600 dark:text-emerald-300" size={20} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Prontidão</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {workspace.checklist.length === 0 ? 0 : Math.round((completedChecklist / workspace.checklist.length) * 100)}%
              </p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="border border-gray-200/70 bg-gradient-to-r from-emerald-50 via-white to-blue-50 dark:border-gray-700 dark:from-emerald-900/10 dark:via-gray-800 dark:to-blue-900/10">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Leitura de prontidao</p>
            <h4 className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
              {nextPhaseRecommendation
                ? `${nextPhaseRecommendation.current.phase.name} pronta para avancar`
                : 'Nenhuma fase pronta para iniciar a proxima'}
            </h4>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              {nextPhaseRecommendation
                ? nextPhaseRecommendation.nextPhase
                  ? `Sugestao: iniciar a fase ${nextPhaseRecommendation.nextPhase.phaseOrder}. ${nextPhaseRecommendation.nextPhase.name}.`
                  : 'Sugestao: concluir o projeto ou revisar o encerramento operacional.'
                : 'Conclua a fase, as tarefas, os itens obrigatorios e treinamentos; depois solicite o aceite do cliente.'}
            </p>
          </div>
          {nextPhaseRecommendation && (
            <button
              type="button"
              onClick={() => void handlePromotePhase(nextPhaseRecommendation.current.phase.id)}
              disabled={promotingPhaseId === nextPhaseRecommendation.current.phase.id}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
            >
              {promotingPhaseId === nextPhaseRecommendation.current.phase.id ? 'Promovendo...' : 'Iniciar proxima fase'}
            </button>
          )}
        </div>
      </Card>

      <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
        <div className="mb-4 flex items-center gap-2">
          <History size={18} className="text-accent-600 dark:text-accent-300" />
          <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Linha do tempo executiva</h4>
        </div>
        <div className="space-y-3">
          {executiveTimeline.map(({ phase, startedAt, completedAt, promotedAt, latestEvent }) => (
            <div
              key={phase.id}
              className={`rounded-2xl border px-4 py-4 ${
                focusedPhaseId === phase.id
                  ? 'border-accent-300 bg-accent-50 dark:border-accent-700 dark:bg-accent-900/10'
                  : 'border-gray-200/70 bg-gray-50 dark:border-gray-700 dark:bg-gray-900/50'
              }`}
            >
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-accent-100 px-2 py-1 text-xs font-semibold text-accent-700 dark:bg-accent-900/30 dark:text-accent-300">
                      Fase {phase.phaseOrder}
                    </span>
                    <StatusBadge status={phase.status} size="sm" />
                  </div>
                  <h4 className="mt-2 text-base font-semibold text-gray-900 dark:text-white">{phase.name}</h4>
                  {latestEvent && (
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{latestEvent.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setFocusedPhaseId(phase.id)}
                  className="rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-200"
                >
                  Focar fase
                </button>
              </div>
              <div className="mt-4 grid gap-2 md:grid-cols-3">
                <div className="rounded-xl bg-white px-3 py-3 dark:bg-gray-800">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Inicio</p>
                  <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
                    {startedAt ? new Date(startedAt).toLocaleDateString('pt-BR') : 'Nao iniciado'}
                  </p>
                </div>
                <div className="rounded-xl bg-white px-3 py-3 dark:bg-gray-800">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Conclusao</p>
                  <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
                    {completedAt ? new Date(completedAt).toLocaleDateString('pt-BR') : 'Em aberto'}
                  </p>
                </div>
                <div className="rounded-xl bg-white px-3 py-3 dark:bg-gray-800">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Promocao</p>
                  <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
                    {promotedAt ? new Date(promotedAt).toLocaleString('pt-BR') : 'Nao promovida'}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
        <div className="grid gap-3 lg:grid-cols-[1.4fr_0.8fr_0.8fr_auto_auto]">
          <input
            type="text"
            value={searchFilter}
            onChange={(event) => setSearchFilter(event.target.value)}
            placeholder="Buscar por titulo ou descricao"
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as 'all' | 'pending' | 'in_progress' | 'blocked' | 'completed'
              )
            }
            className="rounded-xl border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          >
            <option value="all">Todos os status</option>
            <option value="pending">Pendente</option>
            <option value="in_progress">Em andamento</option>
            <option value="blocked">Bloqueado</option>
            <option value="completed">Concluido</option>
          </select>
          <select
            value={priorityFilter}
            onChange={(event) =>
              setPriorityFilter(event.target.value as 'all' | 'low' | 'medium' | 'high' | 'critical')
            }
            className="rounded-xl border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          >
            <option value="all">Todas as prioridades</option>
            <option value="low">Baixa</option>
            <option value="medium">Media</option>
            <option value="high">Alta</option>
            <option value="critical">Critica</option>
          </select>
          <button
            type="button"
            onClick={() => setOnlyOverdue((current) => !current)}
            className={`rounded-xl border px-4 py-2 text-sm font-semibold ${
              onlyOverdue
                ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-300'
                : 'border-gray-300 text-gray-700 dark:border-gray-600 dark:text-gray-200'
            }`}
          >
            {onlyOverdue ? 'Apenas vencidas' : 'Mostrar vencidas'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSearchFilter('');
              setStatusFilter('all');
              setPriorityFilter('all');
              setOnlyOverdue(false);
              setFocusedPhaseId('all');
            }}
            className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 dark:border-gray-600 dark:text-gray-200"
          >
            Limpar filtros
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFocusedPhaseId('all')}
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
              focusedPhaseId === 'all'
                ? 'bg-accent text-white'
                : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
            }`}
          >
            Todas as fases
          </button>
          <button
            type="button"
            onClick={() => setFocusedPhaseId('unassigned')}
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
              focusedPhaseId === 'unassigned'
                ? 'bg-accent text-white'
                : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
            }`}
          >
            Backlog
          </button>
          {workspace.phases.map((phase) => (
            <button
              key={phase.id}
              type="button"
              onClick={() => setFocusedPhaseId(phase.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
                focusedPhaseId === phase.id
                  ? 'bg-accent text-white'
                  : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
              }`}
            >
              {phase.phaseOrder}. {phase.name}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid gap-3 lg:grid-cols-3">
        {phaseOperationalSummary.map(({ phase, total, completed, blocked, overdue, checklistTotal, checklistCompleted, scheduledTrainings, completedTrainings, readyToAdvance }) => (
          <Card
            key={phase.id}
            className={`border border-gray-200/70 bg-gradient-to-br from-white to-gray-50 dark:border-gray-700 dark:from-gray-800 dark:to-gray-900 ${
              focusedPhaseId === phase.id ? 'ring-2 ring-accent ring-offset-2 dark:ring-offset-gray-900' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => setFocusedPhaseId((current) => (current === phase.id ? 'all' : phase.id))}
              className="w-full text-left"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-accent-700 dark:text-accent-300">
                    Fase {phase.phaseOrder}
                  </p>
                  <h4 className="mt-1 text-base font-semibold text-gray-900 dark:text-white">{phase.name}</h4>
                </div>
                <StatusBadge status={phase.status} size="sm" />
              </div>
              <div className="mt-3">
                <ProgressBar value={phase.progressPercentual} size="sm" />
              </div>
              <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                <div className="rounded-xl bg-gray-100 px-2 py-2 dark:bg-gray-700/70">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300">Total</p>
                  <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">{total}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 px-2 py-2 dark:bg-emerald-900/20">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Ok</p>
                  <p className="mt-1 text-lg font-bold text-emerald-700 dark:text-emerald-300">{completed}</p>
                </div>
                <div className="rounded-xl bg-amber-50 px-2 py-2 dark:bg-amber-900/20">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">Bloq</p>
                  <p className="mt-1 text-lg font-bold text-amber-700 dark:text-amber-300">{blocked}</p>
                </div>
                <div className="rounded-xl bg-red-50 px-2 py-2 dark:bg-red-900/20">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-red-700 dark:text-red-300">Atraso</p>
                  <p className="mt-1 text-lg font-bold text-red-700 dark:text-red-300">{overdue}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className={`rounded-full px-2 py-1 text-[11px] font-semibold uppercase tracking-wide ${
                  readyToAdvance
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                    : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
                }`}>
                  {readyToAdvance ? 'Itens operacionais concluidos' : 'Itens pendentes'}
                </span>
                <span className="rounded-full bg-amber-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                  Checklist {checklistCompleted}/{checklistTotal}
                </span>
                <span className="rounded-full bg-blue-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                  Treinos agendados {scheduledTrainings}
                </span>
                <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                  Treinos concluidos {completedTrainings}
                </span>
              </div>
            </button>
              <div className="mt-4 border-t border-gray-200/70 pt-4 dark:border-gray-700">
                <div className="grid gap-3">
                  <input
                    type="text"
                    value={quickTaskDrafts[`phase-summary-${phase.id}`] || ''}
                    onClick={(event) => event.stopPropagation()}
                    onChange={(event) =>
                      setQuickTaskDrafts((current) => ({
                        ...current,
                        [`phase-summary-${phase.id}`]: event.target.value,
                      }))
                    }
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        event.stopPropagation();
                        void handlePhaseQuickTask(phase.id);
                      }
                    }}
                    placeholder="Criar tarefa nesta fase"
                    disabled={creatingTaskColumnId === `phase-summary-${phase.id}`}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        void handlePhaseQuickTask(phase.id);
                      }}
                      disabled={
                        creatingTaskColumnId === `phase-summary-${phase.id}` ||
                        !(quickTaskDrafts[`phase-summary-${phase.id}`] || '').trim()
                      }
                      className="rounded-xl bg-gray-900 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-white disabled:opacity-50 dark:bg-accent"
                    >
                      {creatingTaskColumnId === `phase-summary-${phase.id}` ? 'Criando...' : 'Nova tarefa'}
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        handlePhaseCommentShortcut(phase.id);
                      }}
                      className="rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-200"
                    >
                      Comentar fase
                    </button>
                  </div>
                  <input
                    type="text"
                    value={quickChecklistDrafts[phase.id] || ''}
                    onChange={(event) =>
                      setQuickChecklistDrafts((current) => ({
                        ...current,
                        [phase.id]: event.target.value,
                      }))
                    }
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        void handlePhaseQuickChecklist(phase.id);
                      }
                    }}
                    placeholder="Novo item de checklist"
                    disabled={creatingChecklistPhaseId === phase.id}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  />
                  <div className="grid gap-2 md:grid-cols-[1fr_auto]">
                    <input
                      type="text"
                      value={quickTrainingDrafts[phase.id]?.moduleName || ''}
                      onChange={(event) =>
                        setQuickTrainingDrafts((current) => ({
                          ...current,
                          [phase.id]: {
                            moduleName: event.target.value,
                            trainingDate: current[phase.id]?.trainingDate || '',
                          },
                        }))
                      }
                      placeholder="Treinamento da fase"
                      disabled={creatingTrainingPhaseId === phase.id}
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    />
                    <input
                      type="date"
                      aria-label={`Data do treinamento: ${phase.name}`}
                      value={quickTrainingDrafts[phase.id]?.trainingDate || ''}
                      onChange={(event) =>
                        setQuickTrainingDrafts((current) => ({
                          ...current,
                          [phase.id]: {
                            moduleName: current[phase.id]?.moduleName || '',
                            trainingDate: event.target.value,
                          },
                        }))
                      }
                      disabled={creatingTrainingPhaseId === phase.id}
                      className="rounded-xl border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300">Informe a data. Este registro não cria compromisso na agenda nem confirma horário, consultor ou participantes.</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        void handlePhaseQuickChecklist(phase.id);
                      }}
                      disabled={creatingChecklistPhaseId === phase.id || !(quickChecklistDrafts[phase.id] || '').trim()}
                      className="rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gray-700 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200"
                    >
                      {creatingChecklistPhaseId === phase.id ? 'Criando checklist...' : 'Novo checklist'}
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        void handlePhaseQuickTraining(phase.id);
                      }}
                      disabled={
                        creatingTrainingPhaseId === phase.id ||
                        !(quickTrainingDrafts[phase.id]?.moduleName || '').trim() ||
                        !quickTrainingDrafts[phase.id]?.trainingDate
                      }
                      className="rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gray-700 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200"
                    >
                      {creatingTrainingPhaseId === phase.id ? 'Agendando...' : 'Novo treinamento'}
                    </button>
                  </div>
                </div>
              </div>
          </Card>
        ))}
        <Card className="border border-dashed border-gray-300 bg-white/80 dark:border-gray-700 dark:bg-gray-800/60">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-accent-700 dark:text-accent-300">
                Nova fase
              </p>
              <h4 className="mt-1 text-base font-semibold text-gray-900 dark:text-white">Expandir metodologia do projeto</h4>
            </div>
            <input
              type="text"
              value={newPhaseDraft.name}
              onChange={(event) => setNewPhaseDraft((current) => ({ ...current, name: event.target.value }))}
              placeholder="Nome da nova fase"
              disabled={creatingPhase}
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
            <textarea
              rows={3}
              value={newPhaseDraft.description}
              onChange={(event) => setNewPhaseDraft((current) => ({ ...current, description: event.target.value }))}
              placeholder="Descricao opcional da fase"
              disabled={creatingPhase}
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
            <input
              type="date"
              value={newPhaseDraft.targetDate}
              onChange={(event) => setNewPhaseDraft((current) => ({ ...current, targetDate: event.target.value }))}
              disabled={creatingPhase}
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
            <button
              type="button"
              onClick={() => void handleCreatePhase()}
              disabled={creatingPhase || !newPhaseDraft.name.trim()}
              className="rounded-xl bg-gray-900 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-white disabled:opacity-50 dark:bg-accent"
            >
              {creatingPhase ? 'Criando fase...' : 'Adicionar fase'}
            </button>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers3 size={18} className="text-accent-600 dark:text-accent-300" />
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Execucao por fases</h4>
            </div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Kanban principal com ordem persistente
            </p>
          </div>
          <div className="mb-6 overflow-x-auto pb-2">
            <div className="flex min-w-max gap-4">
              {kanbanColumns.map((column) => (
                <div
                  key={column.id}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (dragOverColumnId !== column.id) {
                      setDragOverColumnId(column.id);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverColumnId === column.id && !dragOverTaskId) {
                      setDragOverColumnId(null);
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (draggedTaskId && dragSourceColumnId) {
                      void handleTaskDrop(
                        draggedTaskId,
                        dragSourceColumnId,
                        column.id,
                        column.tasks.length
                      );
                    } else {
                      resetDragState();
                    }
                  }}
                  className={`w-72 shrink-0 rounded-2xl border p-4 transition-colors ${
                    dragOverColumnId === column.id
                      ? 'border-accent-400 bg-accent-50 dark:border-accent-500 dark:bg-accent-900/10'
                      : 'border-gray-200/70 bg-gray-50 dark:border-gray-700 dark:bg-gray-900/50'
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h5 className="text-sm font-semibold uppercase tracking-wide text-gray-700 dark:text-gray-200">
                      {column.title}
                    </h5>
                    <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                      {column.tasks.length}
                    </span>
                  </div>
                  <div className="mb-3 space-y-2 rounded-2xl border border-dashed border-gray-300 bg-white/80 p-3 dark:border-gray-600 dark:bg-gray-800/70">
                    <input
                      type="text"
                      value={quickTaskDrafts[column.id] || ''}
                      onChange={(event) =>
                        setQuickTaskDrafts((current) => ({
                          ...current,
                          [column.id]: event.target.value,
                        }))
                      }
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          void handleQuickTaskCreate(column.id, column.phaseId);
                        }
                      }}
                      placeholder={column.phaseId ? 'Nova tarefa desta fase' : 'Nova tarefa do backlog'}
                      disabled={creatingTaskColumnId === column.id}
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleQuickTaskCreate(column.id, column.phaseId)}
                      disabled={creatingTaskColumnId === column.id || !(quickTaskDrafts[column.id] || '').trim()}
                      className="w-full rounded-xl bg-gray-900 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-white disabled:opacity-50 dark:bg-accent"
                    >
                      {creatingTaskColumnId === column.id ? 'Criando...' : 'Adicionar tarefa'}
                    </button>
                  </div>
                  <div className="space-y-3">
                    {column.tasks.map((task, index) => {
                      const isOverdue =
                        Boolean(task.dueDate) &&
                        String(task.dueDate).slice(0, 10) < new Date().toISOString().slice(0, 10) &&
                        task.status !== 'completed';
                      const isBlocked = task.status === 'blocked';

                      return (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={() => {
                            setDraggedTaskId(task.id);
                            setDragSourceColumnId(column.id);
                            setDragOverColumnId(column.id);
                            setDragOverTaskId(task.id);
                          }}
                          onDragEnd={resetDragState}
                          onDragOver={(event) => {
                            event.preventDefault();
                            setDragOverColumnId(column.id);
                            setDragOverTaskId(task.id);
                          }}
                          onDrop={(event) => {
                            event.preventDefault();
                            if (draggedTaskId && dragSourceColumnId) {
                              void handleTaskDrop(
                                draggedTaskId,
                                dragSourceColumnId,
                                column.id,
                                index
                              );
                            } else {
                              resetDragState();
                            }
                          }}
                          className={`rounded-2xl border bg-white p-3 shadow-sm dark:bg-gray-800 ${
                            draggedTaskId === task.id
                              ? 'border-accent-400 shadow-xl'
                              : dragOverTaskId === task.id && draggedTaskId !== task.id
                                ? 'border-accent-300 ring-2 ring-accent-200 dark:border-accent-500'
                                : isBlocked
                                  ? 'border-amber-300 bg-amber-50/70 dark:border-amber-700 dark:bg-amber-900/10'
                                  : isOverdue
                                    ? 'border-red-300 bg-red-50/70 dark:border-red-700 dark:bg-red-900/10'
                                    : 'border-gray-200/70 dark:border-gray-700'
                          }`}
                        >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1">
                                      {editingTaskId === task.id ? (
                                        <div className="space-y-2">
                                          <input
                                            type="text"
                                            value={taskDrafts[task.id]?.title || ''}
                                            onChange={(event) =>
                                              setTaskDrafts((current) => ({
                                                ...current,
                                                [task.id]: {
                                                  title: event.target.value,
                                                  description: current[task.id]?.description || '',
                                                },
                                              }))
                                            }
                                            className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                                          />
                                          <textarea
                                            value={taskDrafts[task.id]?.description || ''}
                                            onChange={(event) =>
                                              setTaskDrafts((current) => ({
                                                ...current,
                                                [task.id]: {
                                                  title: current[task.id]?.title || task.title,
                                                  description: event.target.value,
                                                },
                                              }))
                                            }
                                            rows={3}
                                            className="w-full rounded-lg border border-gray-300 px-2 py-2 text-xs dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                                          />
                                          <div className="flex gap-2">
                                            <button
                                              type="button"
                                              onClick={() => void handleTaskInlineSave(task.id)}
                                              disabled={busyTaskId === task.id}
                                              className="rounded-lg bg-gray-900 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white disabled:opacity-50 dark:bg-accent"
                                            >
                                              Salvar
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => setEditingTaskId(null)}
                                              className="rounded-lg border border-gray-300 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-200"
                                            >
                                              Cancelar
                                            </button>
                                          </div>
                                        </div>
                                      ) : (
                                        <>
                                          <p className="text-sm font-semibold text-gray-900 dark:text-white">{task.title}</p>
                                          {task.description && (
                                            <p className="mt-1 line-clamp-3 text-xs text-gray-500 dark:text-gray-400">{task.description}</p>
                                          )}
                                        </>
                                      )}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                      <StatusBadge status={task.status} size="sm" />
                                      {editingTaskId !== task.id && (
                                        <button
                                          type="button"
                                          onClick={() => startTaskEdit(task.id, task.title, task.description)}
                                          className="rounded-lg border border-gray-200 p-1.5 text-gray-500 transition-colors hover:border-accent-300 hover:text-accent-700 dark:border-gray-600 dark:text-gray-300 dark:hover:border-accent-500 dark:hover:text-accent-300"
                                        >
                                          <PencilLine size={14} />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                                    {task.priority} • {task.dueDate ? new Date(task.dueDate).toLocaleDateString('pt-BR') : 'Sem prazo'}
                                  </p>
                                  {(isOverdue || isBlocked) && (
                                    <div className="mt-2 flex flex-wrap gap-2">
                                      {isOverdue && (
                                        <span className="rounded-full bg-red-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-red-700 dark:bg-red-900/30 dark:text-red-300">
                                          Vencida
                                        </span>
                                      )}
                                      {isBlocked && (
                                        <span className="rounded-full bg-amber-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                                          Bloqueada
                                        </span>
                                      )}
                                    </div>
                                  )}
                                  <div className="mt-2">
                                    <ProgressBar value={task.progress} size="sm" />
                                  </div>
                                  <div className="mt-3 grid gap-2">
                                    <label className="text-xs text-gray-600 dark:text-gray-300">
                                      Responsável
                                      <select aria-label={`Responsável: ${task.title}`} value={task.assigneeId || ''}
                                        disabled={busyTaskId === task.id || assigneesLoading || Boolean(assigneeError)}
                                        onChange={(event) => void handleTaskExecutionChange(task.id,{assigneeId:event.target.value || null})}
                                        className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs dark:border-gray-600 dark:bg-gray-700">
                                        <option value="">Não atribuído</option>
                                        {task.assigneeId && !assignees.some(person => person.id === task.assigneeId) && <option value={task.assigneeId}>{task.assigneeName || 'Responsável atual'} (sem acesso atual)</option>}
                                        {assignees.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
                                      </select>
                                    </label>
                                    {assigneeError && <p className="text-xs text-red-600">{assigneeError}</p>}
                                    <select
                                      value={task.priority}
                                      onChange={(event) =>
                                        void handleTaskExecutionChange(task.id, {
                                          priority: event.target.value as 'low' | 'medium' | 'high' | 'critical',
                                        })
                                      }
                                      disabled={busyTaskId === task.id}
                                      className="rounded-lg border border-gray-300 px-2 py-2 text-xs dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                                    >
                                      <option value="low">Baixa</option>
                                      <option value="medium">Media</option>
                                      <option value="high">Alta</option>
                                      <option value="critical">Critica</option>
                                    </select>
                                    <input
                                      type="date"
                                      value={task.dueDate ? String(task.dueDate).slice(0, 10) : ''}
                                      onChange={(event) =>
                                        void handleTaskExecutionChange(task.id, {
                                          dueDate: event.target.value || null,
                                        })
                                      }
                                      disabled={busyTaskId === task.id}
                                      className="rounded-lg border border-gray-300 px-2 py-2 text-xs dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                                    />
                                  </div>
                                  <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-gray-400 dark:text-gray-500">
                                    Ordem {((task.taskOrder ?? index) + 1).toString().padStart(2, '0')}
                                  </p>
                                </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            {visiblePhaseDetails.map((phase) => {
              const phaseTasks = tasksByPhase.get(phase.id) || [];
              const phaseDraft = phaseDrafts[phase.id];
              return (
                <div key={phase.id} className="rounded-2xl border border-gray-200/70 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-accent-100 px-2 py-1 text-xs font-semibold text-accent-700 dark:bg-accent-900/30 dark:text-accent-300">
                          Fase {phase.phaseOrder}
                        </span>
                        <StatusBadge status={phase.status} size="sm" />
                      </div>
                      {editingPhaseId === phase.id ? (
                        <div className="mt-2 space-y-2">
                          <input
                            type="text"
                            value={phaseDraft?.name || ''}
                            onChange={(event) =>
                              setPhaseDrafts((current) => ({
                                ...current,
                                [phase.id]: {
                                  name: event.target.value,
                                  description: current[phase.id]?.description || '',
                                  targetDate: current[phase.id]?.targetDate || '',
                                  status: current[phase.id]?.status || phase.status,
                                },
                              }))
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                          />
                          <textarea
                            rows={3}
                            value={phaseDraft?.description || ''}
                            onChange={(event) =>
                              setPhaseDrafts((current) => ({
                                ...current,
                                [phase.id]: {
                                  name: current[phase.id]?.name || phase.name,
                                  description: event.target.value,
                                  targetDate: current[phase.id]?.targetDate || '',
                                  status: current[phase.id]?.status || phase.status,
                                },
                              }))
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                          />
                          <div className="grid gap-2 md:grid-cols-2">
                            <input
                              type="date"
                              value={phaseDraft?.targetDate || ''}
                              onChange={(event) =>
                                setPhaseDrafts((current) => ({
                                  ...current,
                                  [phase.id]: {
                                    name: current[phase.id]?.name || phase.name,
                                    description: current[phase.id]?.description || '',
                                    targetDate: event.target.value,
                                    status: current[phase.id]?.status || phase.status,
                                  },
                                }))
                              }
                              className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                            />
                            <select
                              value={phaseDraft?.status || phase.status}
                              onChange={(event) =>
                                setPhaseDrafts((current) => ({
                                  ...current,
                                  [phase.id]: {
                                    name: current[phase.id]?.name || phase.name,
                                    description: current[phase.id]?.description || '',
                                    targetDate: current[phase.id]?.targetDate || '',
                                    status: event.target.value as 'pending' | 'in_progress' | 'completed' | 'blocked',
                                  },
                                }))
                              }
                              className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                            >
                              <option value="pending">Pendente</option>
                              <option value="in_progress">Em andamento</option>
                              <option value="blocked">Bloqueada</option>
                              <option value="completed">Concluída</option>
                            </select>
                          </div>
                        </div>
                      ) : (
                        <>
                          <h5 className="mt-2 text-lg font-semibold text-gray-900 dark:text-white">{phase.name}</h5>
                          {phase.description && (
                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{phase.description}</p>
                          )}
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Meta: {phase.targetDate ? new Date(phase.targetDate).toLocaleDateString('pt-BR') : 'Nao definida'}
                          </p>
                        </>
                      )}
                    </div>
                    <div className="min-w-[220px] space-y-2">
                      <ProgressBar value={phase.progressPercentual} size="sm" />
                      <div className="flex flex-wrap gap-2">
                        {editingPhaseId === phase.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleSavePhase(phase.id)}
                              className="rounded-lg bg-gray-900 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-white dark:bg-accent"
                            >
                              Salvar fase
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPhaseId(null)}
                              className="rounded-lg border border-gray-300 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-200"
                            >
                              Cancelar
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startPhaseEdit(phase)}
                              className="rounded-lg border border-gray-300 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-200"
                            >
                              Editar fase
                            </button>
                            {phase.status === 'completed' && (
                              <button type="button" onClick={() => { setReopenPhaseId(phase.id); setReopenReason(''); setPhaseError(null); }}
                                className="rounded-lg border border-amber-400 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                                Reabrir fase
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDeletePhase(phase.id)}
                              disabled={deletingPhaseId === phase.id}
                              className="rounded-lg border border-red-300 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-red-700 disabled:opacity-50 dark:border-red-700 dark:text-red-300"
                            >
                              {deletingPhaseId === phase.id ? 'Removendo...' : 'Excluir fase'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {reopenPhaseId === phase.id && (
                    <div className="mt-4 space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4 dark:bg-amber-900/20">
                      <p className="text-sm text-amber-900 dark:text-amber-200">Somente administradores e gestores podem reabrir. O aceite anterior sera invalidado e a fase precisara ser concluida e aceita novamente. Fases posteriores iniciadas impedem a reabertura.</p>
                      <label htmlFor={`reopen-reason-${phase.id}`} className="block text-sm font-semibold text-gray-800 dark:text-gray-100">Justificativa obrigatoria</label>
                      <textarea id={`reopen-reason-${phase.id}`} value={reopenReason} onChange={(event) => setReopenReason(event.target.value)} maxLength={1000}
                        className="w-full rounded-lg border border-gray-300 p-2 text-sm dark:bg-gray-700 dark:text-white" placeholder="Descreva o motivo da reabertura (minimo 10 caracteres)" />
                      <div className="flex gap-2">
                        <button type="button" disabled={reopening} onClick={() => void handleReopenPhase(phase.id)} className="rounded-lg bg-amber-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{reopening ? 'Reabrindo...' : 'Confirmar reabertura'}</button>
                        <button type="button" disabled={reopening} onClick={() => { setReopenPhaseId(null); setReopenReason(''); }} className="rounded-lg border border-gray-400 px-3 py-2 text-sm">Cancelar</button>
                      </div>
                    </div>
                  )}

                  <div className="mt-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Ajustes finos das tarefas da fase
                    </p>
                  </div>
                  <div className="grid gap-3 lg:grid-cols-2">
                    {phaseTasks.length === 0 ? (
                      <div className="rounded-xl bg-white px-3 py-3 text-sm text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                        Nenhuma tarefa vinculada a esta fase.
                      </div>
                    ) : (
                      phaseTasks.map((task) => (
                        <div key={task.id} className="rounded-xl bg-white px-3 py-3 dark:bg-gray-800">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-medium text-gray-900 dark:text-white">{task.title}</p>
                            <StatusBadge status={task.status} size="sm" />
                          </div>
                          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            Prioridade: {task.priority} • Prazo: {task.dueDate ? new Date(task.dueDate).toLocaleDateString('pt-BR') : 'Nao definido'}
                          </p>
                          <div className="mt-2">
                            <ProgressBar value={task.progress} size="sm" />
                          </div>
                          <div className="mt-3 grid gap-2 md:grid-cols-3">
                            <select
                              value={task.phaseId || ''}
                              onChange={(event) =>
                                void handleTaskExecutionChange(task.id, {
                                  phaseId: event.target.value || null,
                                })
                              }
                              disabled={busyTaskId === task.id}
                              className="rounded-lg border border-gray-300 px-2 py-2 text-xs dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                            >
                              <option value="">Sem fase</option>
                              {workspace.phases.map((phaseOption) => (
                                <option key={phaseOption.id} value={phaseOption.id}>
                                  {phaseOption.phaseOrder}. {phaseOption.name}
                                </option>
                              ))}
                            </select>
                            <select
                              value={task.status}
                              onChange={(event) =>
                                void handleTaskExecutionChange(task.id, {
                                  status: event.target.value,
                                  progress:
                                    event.target.value === 'completed'
                                      ? 100
                                      : event.target.value === 'pending'
                                        ? 0
                                        : task.progress,
                                })
                              }
                              disabled={busyTaskId === task.id}
                              className="rounded-lg border border-gray-300 px-2 py-2 text-xs dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                            >
                              <option value="pending">Pendente</option>
                              <option value="in_progress">Em andamento</option>
                              <option value="blocked">Bloqueado</option>
                              <option value="completed">Concluido</option>
                            </select>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={task.progress}
                              onChange={(event) =>
                                void handleTaskExecutionChange(task.id, {
                                  progress: Number(event.target.value || 0),
                                  status:
                                    Number(event.target.value || 0) >= 100
                                      ? 'completed'
                                      : Number(event.target.value || 0) > 0
                                        ? 'in_progress'
                                        : 'pending',
                                })
                              }
                              disabled={busyTaskId === task.id}
                              className="rounded-lg border border-gray-300 px-2 py-2 text-xs dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
            {focusedPhaseId === 'unassigned' && (
              <div className="rounded-2xl border border-gray-200/70 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="rounded-full bg-gray-200 px-2 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                      Backlog
                    </span>
                    <h5 className="mt-2 text-lg font-semibold text-gray-900 dark:text-white">Tarefas sem fase vinculada</h5>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                      Essas tarefas ainda nao foram distribuídas para uma etapa operacional.
                    </p>
                  </div>
                </div>
                <div className="mt-4 grid gap-3 lg:grid-cols-2">
                  {(tasksByPhase.get('unassigned') || []).map((task) => (
                    <div key={task.id} className="rounded-xl bg-white px-3 py-3 dark:bg-gray-800">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-gray-900 dark:text-white">{task.title}</p>
                        <StatusBadge status={task.status} size="sm" />
                      </div>
                      {task.description && (
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{task.description}</p>
                      )}
                      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        Prioridade: {task.priority} • Prazo: {task.dueDate ? new Date(task.dueDate).toLocaleDateString('pt-BR') : 'Nao definido'}
                      </p>
                      <div className="mt-2">
                        <ProgressBar value={task.progress} size="sm" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {visiblePhaseDetails.length === 0 && focusedPhaseId !== 'unassigned' && (
              <div className="rounded-2xl border border-dashed border-gray-300 px-4 py-6 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                Nenhuma fase operacional corresponde ao filtro selecionado.
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="mb-4 flex items-center gap-2">
              <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-300" />
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Checklist operacional</h4>
            </div>
            <div className="space-y-3">
              {visibleChecklist.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl border px-4 py-3 ${
                    item.isCompleted
                      ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900/40 dark:bg-emerald-900/10'
                      : 'border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-900/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      {editingChecklistId === item.id ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={checklistDrafts[item.id]?.title || ''}
                            onChange={(event) =>
                              setChecklistDrafts((current) => ({
                                ...current,
                                [item.id]: {
                                  title: event.target.value,
                                  description: current[item.id]?.description || '',
                                  projectPhaseId: current[item.id]?.projectPhaseId || '',
                                  isRequired: current[item.id]?.isRequired ?? item.isRequired,
                                },
                              }))
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                          />
                          <textarea
                            rows={2}
                            value={checklistDrafts[item.id]?.description || ''}
                            onChange={(event) =>
                              setChecklistDrafts((current) => ({
                                ...current,
                                [item.id]: {
                                  title: current[item.id]?.title || item.title,
                                  description: event.target.value,
                                  projectPhaseId: current[item.id]?.projectPhaseId || '',
                                  isRequired: current[item.id]?.isRequired ?? item.isRequired,
                                },
                              }))
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                          />
                          <div className="grid gap-2 md:grid-cols-2">
                            <select
                              value={checklistDrafts[item.id]?.projectPhaseId || ''}
                              onChange={(event) =>
                                setChecklistDrafts((current) => ({
                                  ...current,
                                  [item.id]: {
                                    title: current[item.id]?.title || item.title,
                                    description: current[item.id]?.description || '',
                                    projectPhaseId: event.target.value,
                                    isRequired: current[item.id]?.isRequired ?? item.isRequired,
                                  },
                                }))
                              }
                              className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                            >
                              <option value="">Sem fase</option>
                              {workspace.phases.map((phase) => (
                                <option key={phase.id} value={phase.id}>
                                  {phase.phaseOrder}. {phase.name}
                                </option>
                              ))}
                            </select>
                            <label className="flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-200">
                              <input
                                type="checkbox"
                                checked={Boolean(checklistDrafts[item.id]?.isRequired)}
                                onChange={(event) =>
                                  setChecklistDrafts((current) => ({
                                    ...current,
                                    [item.id]: {
                                      title: current[item.id]?.title || item.title,
                                      description: current[item.id]?.description || '',
                                      projectPhaseId: current[item.id]?.projectPhaseId || '',
                                      isRequired: event.target.checked,
                                    },
                                  }))
                                }
                              />
                              Obrigatório
                            </label>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="font-medium text-gray-900 dark:text-white">{item.title}</p>
                          {item.description && (
                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{item.description}</p>
                          )}
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {item.isRequired ? 'Obrigatório' : 'Opcional'}
                            {item.projectPhaseId
                              ? ` • ${workspace.phases.find((phase) => phase.id === item.projectPhaseId)?.name || 'Fase vinculada'}`
                              : ' • Sem fase'}
                          </p>
                        </>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <StatusBadge status={item.isCompleted ? 'Concluido' : 'Pendente'} size="sm" />
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleChecklistToggle(item.id, item.isCompleted)}
                          disabled={busyChecklistId === item.id}
                          className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-gray-700 shadow-sm disabled:opacity-50 dark:bg-gray-800 dark:text-gray-200"
                        >
                          {busyChecklistId === item.id
                            ? 'Salvando...'
                            : item.isCompleted
                              ? 'Reabrir'
                              : 'Concluir'}
                        </button>
                        {editingChecklistId === item.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleSaveChecklistDetails(item.id)}
                              className="rounded-lg border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 dark:border-gray-600 dark:text-gray-200"
                            >
                              Salvar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingChecklistId(null)}
                              className="rounded-lg border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 dark:border-gray-600 dark:text-gray-200"
                            >
                              Cancelar
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startChecklistEdit(item)}
                              className="rounded-lg border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 dark:border-gray-600 dark:text-gray-200"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteChecklist(item.id)}
                              disabled={deletingChecklistId === item.id}
                              className="rounded-lg border border-red-300 px-3 py-1 text-xs font-semibold text-red-700 disabled:opacity-50 dark:border-red-700 dark:text-red-300"
                            >
                              {deletingChecklistId === item.id ? 'Excluindo...' : 'Excluir'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-2xl bg-gray-50 p-4 dark:bg-gray-900/50">
              <div className="mb-2 flex items-center gap-2">
                <CalendarClock size={16} className="text-accent-600 dark:text-accent-300" />
                <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">Leitura para Go Live</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {workspace.project.forecastDate
                  ? `Go Live previsto para ${new Date(workspace.project.forecastDate).toLocaleDateString('pt-BR')}.`
                  : 'Go Live ainda não previsto.'}
              </p>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                {workspace.checklist.length === 0
                  ? 'Nenhum item de checklist cadastrado. A prontidão para homologação não pode ser confirmada.'
                  : workspace.checklist.length === completedChecklist
                    ? 'Todos os itens de checklist estão concluídos. Verifique também fases, tarefas, treinamentos e aceite antes da homologação.'
                    : `Ainda faltam ${workspace.checklist.length - completedChecklist} itens de checklist. Verifique também os demais critérios de avanço.`}
              </p>
            </div>
          </Card>

          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="mb-4 flex items-center gap-2">
              <CalendarClock size={18} className="text-blue-600 dark:text-blue-300" />
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Treinamentos da fase</h4>
            </div>
            <div className="space-y-3">
              {visibleTrainings.map((training) => (
                <div key={training.id} className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 dark:border-blue-900/30 dark:bg-blue-900/10">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{training.moduleName}</p>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                        {formatTrainingDay(training.trainingDate)} • {training.durationHours}h
                      </p>
                    </div>
                    <StatusBadge status={training.status} size="sm" />
                  </div>
                  <div className="mt-3 grid gap-2 md:grid-cols-3">
                    <select
                      value={training.status}
                      onChange={(event) =>
                        void handleTrainingUpdate(training.id, {
                          status: event.target.value as 'scheduled' | 'completed' | 'cancelled',
                        })
                      }
                      className="rounded-lg border border-gray-300 px-2 py-2 text-xs dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    >
                      <option value="scheduled">Agendado</option>
                      <option value="completed">Concluido</option>
                      <option value="cancelled">Cancelado</option>
                    </select>
                    <input
                      type="date"
                      value={training.trainingDate ? String(training.trainingDate).slice(0, 10) : ''}
                      onChange={(event) =>
                        void handleTrainingUpdate(training.id, {
                          trainingDate: event.target.value || null,
                        })
                      }
                      className="rounded-lg border border-gray-300 px-2 py-2 text-xs dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    />
                    <input
                      type="number"
                      min="1"
                      step="0.5"
                      value={training.durationHours}
                      onChange={(event) =>
                        void handleTrainingUpdate(training.id, {
                          durationHours: Number(event.target.value || 1),
                        })
                      }
                      className="rounded-lg border border-gray-300 px-2 py-2 text-xs dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  {training.projectPhaseId && (
                    <p className="mt-2 text-xs text-blue-700 dark:text-blue-300">
                      Fase: {workspace.phases.find((phase) => phase.id === training.projectPhaseId)?.name || 'Fase vinculada'}
                    </p>
                  )}
                </div>
              ))}
              {visibleTrainings.length === 0 && (
                <div className="rounded-2xl border border-dashed border-gray-300 px-4 py-6 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                  Nenhum treinamento encontrado para o foco atual.
                </div>
              )}
            </div>
          </Card>

          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="mb-4 flex items-center gap-2">
              <MessageSquareText size={18} className="text-accent-600 dark:text-accent-300" />
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Comentarios por fase</h4>
            </div>
            <div className="space-y-3">
              <select
                value={commentPhaseId}
                onChange={(event) => setCommentPhaseId(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                <option value="">Comentario geral do projeto</option>
                {workspace.phases.map((phase) => (
                  <option key={phase.id} value={phase.id}>
                    {phase.phaseOrder}. {phase.name}
                  </option>
                ))}
              </select>
              <textarea
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                rows={4}
                placeholder="Registre decisões, pendências, riscos ou próximos passos da fase..."
                className="w-full rounded-2xl border-2 border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm transition-all duration-200 hover:border-gray-400 focus:border-accent-600 focus:ring-4 focus:ring-accent-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:border-gray-500 dark:focus:border-accent-500 dark:focus:ring-accent-900/40"
              />
              <button
                type="button"
                onClick={() => void handleCommentSubmit()}
                disabled={commentLoading || !commentText.trim()}
                className="rounded-xl bg-gradient-to-r from-accent to-accent-dark px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {commentLoading ? 'Salvando...' : 'Registrar comentario'}
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {visibleComments.map((comment) => (
                <div key={comment.id} className="rounded-2xl bg-gray-50 px-4 py-3 dark:bg-gray-900/50">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {comment.authorName || 'Sistema'}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(comment.createdAt).toLocaleString('pt-BR')}
                    </p>
                  </div>
                  <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">{comment.content}</p>
                  {comment.projectPhaseId && (
                    <p className="mt-2 text-xs text-accent-700 dark:text-accent-300">
                      Fase: {workspace.phases.find((phase) => phase.id === comment.projectPhaseId)?.name || 'Fase vinculada'}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="mb-4 flex items-center gap-2">
              <History size={18} className="text-accent-600 dark:text-accent-300" />
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Historico operacional</h4>
            </div>
            <div className="space-y-3">
              {visibleHistory.map((entry) => (
                <div key={entry.id} className="rounded-2xl bg-gray-50 px-4 py-3 dark:bg-gray-900/50">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{entry.description}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(entry.createdAt).toLocaleString('pt-BR')}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {entry.userName || 'Sistema'} • {entry.action}
                  </p>
                </div>
              ))}
              {visibleHistory.length === 0 && (
                <div className="rounded-2xl border border-dashed border-gray-300 px-4 py-6 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                  Nenhum evento operacional encontrado para o foco atual.
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
