import { useQuery, type UseQueryOptions } from '@tanstack/react-query';

export function useApiQuery<T>(
  key: unknown[],
  fetcher: () => Promise<T>,
  options?: Omit<UseQueryOptions<T, Error, T>, 'queryKey' | 'queryFn'>
) {
  return useQuery<T, Error>({
    queryKey: key,
    queryFn: fetcher,
    ...options,
  });
}

