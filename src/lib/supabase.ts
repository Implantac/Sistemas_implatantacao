// Camada legada de compatibilidade com Supabase
// Este arquivo é mantido por compatibilidade retroativa, mas não usa mais Supabase
// A aplicação agora usa PostgreSQL diretamente via backend Express
import type { User } from '@supabase/supabase-js';

type AuthSession = { user: User } | null;
type AuthResponse<T> = Promise<{ data: T; error: Error | null }>;
type SubscriptionResponse = { data: { subscription: { unsubscribe: () => void } } };

// Cliente Supabase simulado para compatibilidade com o frontend legado
export const supabase = {
  from: (_table: string) => ({
    select: async (_columns?: string, _options?: any) => {
      // O frontend deve usar os endpoints da API em vez disso
      console.warn('Supabase client is deprecated. Use API endpoints via services/api.ts');
      return { data: [], error: new Error('Use API endpoints instead') };
    },
    insert: async (_data: any) => {
      return { data: null, error: new Error('Use API endpoints instead') };
    },
    update: async (_data: any) => {
      return { data: null, error: new Error('Use API endpoints instead') };
    },
    delete: async () => {
      return { data: null, error: new Error('Use API endpoints instead') };
    }
  }),
  auth: {
    getSession: async (): AuthResponse<{ session: AuthSession }> => ({ data: { session: null }, error: null }),
    signIn: async (): AuthResponse<null> => ({ data: null, error: new Error('Use /api/auth endpoints') }),
    signInWithPassword: async (_credentials: { email: string; password: string }): AuthResponse<{ user: User | null }> => ({ data: { user: null }, error: new Error('Use /api/auth endpoints') }),
    signUp: async (_payload: {
      email: string;
      password: string;
      options?: { data?: Record<string, unknown> };
    }): AuthResponse<{ user: User | null }> => ({ data: { user: null }, error: new Error('Use /api/auth endpoints') }),
    resetPasswordForEmail: async (_email: string, _options?: { redirectTo?: string }): AuthResponse<null> => ({ data: null, error: new Error('Use /api/auth endpoints') }),
    updateUser: async (_payload: { data?: { name?: string; avatar?: string } }): AuthResponse<{ user: User | null }> => ({ data: { user: null }, error: new Error('Use /api/auth endpoints') }),
    signOut: async (): Promise<{ error: Error | null }> => ({ error: null }),
    onAuthStateChange: (_callback?: (event: string, session: AuthSession) => void): SubscriptionResponse => ({ 
      data: { 
        subscription: { 
          unsubscribe: () => {} 
        } 
      } 
    })
  },
  channel: (_name: string) => ({
    on: () => ({ subscribe: () => ({}) }),
    subscribe: () => ({})
  }),
  removeChannel: () => {}
};

export const checkSupabaseConnection = async (): Promise<boolean> => {
  // Este é um shim de compatibilidade: sempre retorna false
  // Use o health check da API do backend: GET /api/health
  console.warn('checkSupabaseConnection is deprecated. Use GET /api/health instead');
  return false;
};

// Observação: este é um shim de compatibilidade para código legado. A aplicação agora usa:
// - PostgreSQL para banco de dados (apenas backend via src/lib/database.ts)
// - API Express para todas as operações (via src/services/api.ts)
// - bcrypt para autenticação (apenas backend via src/server.ts)
//
// O frontend deve usar:
// - src/services/api.ts para todas as chamadas de API
// - React Query para gerenciamento de estado
// - AuthContext para estado de autenticação
