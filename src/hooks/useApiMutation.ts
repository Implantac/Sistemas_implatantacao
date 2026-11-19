import { useMutation, type UseMutationOptions } from '@tanstack/react-query';

export function useApiMutation<TInput, TOutput>(
  mutationFn: (input: TInput) => Promise<TOutput>,
  options?: Omit<UseMutationOptions<TOutput, Error, TInput>, 'mutationFn'>
) {
  return useMutation<TOutput, Error, TInput>({
    mutationFn,
    ...options,
  });
}

