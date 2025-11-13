import { supabase } from '../lib/supabase';
import { PostgrestError } from '@supabase/supabase-js';

export const handleSupabaseError = (error: PostgrestError | Error | null): string => {
  if (!error) return 'Erro desconhecido';

  if ('code' in error) {
    switch (error.code) {
      case '23505':
        return 'Este registro já existe no sistema';
      case '23503':
        return 'Não é possível excluir este registro pois está sendo usado em outro local';
      case '42P01':
        return 'Tabela não encontrada. Verifique se as migrações foram executadas';
      case 'PGRST116':
        return 'Registro não encontrado';
      default:
        return error.message || 'Erro ao processar a requisição';
    }
  }

  return error.message || 'Erro ao processar a requisição';
};

export const withRetry = async <T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  delay = 1000
): Promise<T> => {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      if (attempt < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay * (attempt + 1)));
      }
    }
  }

  throw lastError;
};

export const batchInsert = async <T extends Record<string, unknown>>(
  table: string,
  data: T[],
  batchSize = 100
): Promise<void> => {
  for (let i = 0; i < data.length; i += batchSize) {
    const batch = data.slice(i, i + batchSize);
    const { error } = await supabase.from(table).insert(batch);

    if (error) {
      throw new Error(`Batch insert failed at index ${i}: ${error.message}`);
    }
  }
};

export const safeQuery = async <T>(
  queryFn: () => Promise<{ data: T | null; error: PostgrestError | null }>
): Promise<T | null> => {
  try {
    const { data, error } = await queryFn();

    if (error) {
      console.error('Query error:', error);
      return null;
    }

    return data;
  } catch (err) {
    console.error('Unexpected error:', err);
    return null;
  }
};

export const checkTableExists = async (tableName: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from(tableName)
      .select('*', { count: 'exact', head: true })
      .limit(0);

    return !error || error.code !== '42P01';
  } catch {
    return false;
  }
};
