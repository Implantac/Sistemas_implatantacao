import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { Task } from '../types';

/**
 * Hook para buscar todas as tarefas
 * @returns Query object com dados das tarefas
 */
export const useTasks = () => {
  return useQuery({
    queryKey: ['tasks'],
    queryFn: api.tasks.getAll,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

/**
 * Hook para buscar tarefas de um projeto específico
 * @param projectId - ID do projeto
 * @returns Query object com dados das tarefas do projeto
 */
export const useProjectTasks = (projectId: string) => {
  return useQuery({
    queryKey: ['tasks', 'project', projectId],
    queryFn: () => api.tasks.getByProject(projectId),
    enabled: !!projectId,
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Hook para buscar uma tarefa específica
 * @param id - ID da tarefa
 * @returns Query object com dados da tarefa
 */
export const useTask = (id: string) => {
  return useQuery({
    queryKey: ['tasks', id],
    queryFn: () => api.tasks.getAll().then(tasks => tasks.find(t => t.id === id)),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Hook para criar uma nova tarefa
 * @returns Mutation object para criação de tarefa
 */
export const useCreateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: api.tasks.create,
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      if (data.project_id) {
        queryClient.invalidateQueries({ queryKey: ['tasks', 'project', data.project_id] });
      }
    },
  });
};

/**
 * Hook para atualizar uma tarefa
 * @returns Mutation object para atualização de tarefa
 */
export const useUpdateTask = () => {
  const queryClient = useQueryClient();

  return useMutation<Task, Error, { id: string; data: Partial<Task> }>({
    mutationFn: ({ id, data }: { id: string; data: Partial<Task> }) =>
      api.tasks.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks', id] });
    },
  });
};

/**
 * Hook para excluir uma tarefa
 * @returns Mutation object para exclusão de tarefa
 */
export const useDeleteTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: api.tasks.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
};
