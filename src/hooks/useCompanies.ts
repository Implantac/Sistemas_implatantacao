import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { Company } from '../types';

/**
 * Hook para buscar todas as empresas
 * @returns Query object com dados das empresas
 */
export const useCompanies = () => {
  return useQuery({
    queryKey: ['companies'],
    queryFn: api.companies.getAll,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

/**
 * Hook para buscar uma empresa específica
 * @param id - ID da empresa
 * @returns Query object com dados da empresa
 */
export const useCompany = (id: string) => {
  return useQuery({
    queryKey: ['companies', id],
    queryFn: () => api.companies.getById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Hook para criar uma nova empresa
 * @returns Mutation object para criação de empresa
 */
export const useCreateCompany = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: api.companies.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
    },
  });
};

/**
 * Hook para atualizar uma empresa
 * @returns Mutation object para atualização de empresa
 */
export const useUpdateCompany = () => {
  const queryClient = useQueryClient();

  return useMutation<Company, Error, { id: string; data: Partial<Company> }>({
    mutationFn: ({ id, data }: { id: string; data: Partial<Company> }) =>
      api.companies.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      queryClient.invalidateQueries({ queryKey: ['companies', id] });
    },
  });
};

/**
 * Hook para excluir uma empresa
 * @returns Mutation object para exclusão de empresa
 */
export const useDeleteCompany = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: api.companies.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
    },
  });
};
