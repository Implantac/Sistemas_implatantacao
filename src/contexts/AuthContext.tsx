import React, { createContext, useContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '../services/api';
import {
  AUTH_TOKEN_STORAGE_KEY,
  AUTH_USER_STORAGE_KEY,
  clearStoredAuthSession,
  AuthVerificationError
} from '../lib/authSession';

type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  companyId?: string;
  organizationId?: string;
  avatar?: string;
  isActive?: boolean;
  lastLogin?: string;
};

interface AuthContextType {
  user: AuthenticatedUser | null;
  loading: boolean;
  sessionUnavailable: boolean;
  retrySession: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  applyPasswordReset: (token: string, password: string) => Promise<void>;
  updateProfile: (data: { name?: string; avatar?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

const storedToken = () => localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || localStorage.getItem('authToken') || localStorage.getItem('auth_token');

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionUnavailable, setSessionUnavailable] = useState(false);
  const authGeneration = useRef(0);

  const retrySession = useCallback(async () => {
    const generation = ++authGeneration.current;
    setLoading(true);
    setUser(null);
    setSessionUnavailable(false);
    const legacyToken = localStorage.getItem('authToken') || localStorage.getItem('auth_token');
    const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || legacyToken;
    if (!token) {
      if (generation === authGeneration.current) { setUser(null); setLoading(false); }
      return;
    }
    try {
      const me = await api.auth.me(token);
      if (generation !== authGeneration.current) return;
      if (storedToken() !== token) { setSessionUnavailable(Boolean(storedToken())); return; }
      setUser(me);
      if (legacyToken && !localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)) localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, legacyToken);
      if (me.organizationId) localStorage.setItem('orgId', me.organizationId);
      localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(me));
    } catch (error) {
      if (generation !== authGeneration.current) return;
      if (storedToken() !== token) { setUser(null); setSessionUnavailable(Boolean(storedToken())); return; }
      setUser(null);
      if (error instanceof AuthVerificationError && error.status === 401) {
        clearStoredAuthSession();
      } else {
        // Never trust cached identity while verification is unavailable, but
        // preserve the token so a transient outage does not destroy the session.
        localStorage.removeItem(AUTH_USER_STORAGE_KEY);
        localStorage.removeItem('orgId');
        setSessionUnavailable(true);
      }
    } finally {
      if (generation === authGeneration.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void retrySession();
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea && event.storageArea !== window.localStorage) return;
      if (event.key === null || [AUTH_TOKEN_STORAGE_KEY, 'authToken', 'auth_token'].includes(event.key)) {
        // Never reuse the previous identity after another tab changes credentials.
        void retrySession();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => { authGeneration.current++; window.removeEventListener('storage', onStorage); };
  }, [retrySession]);

  const signIn = async (email: string, password: string) => {
    const generation = ++authGeneration.current;
    const previousToken = storedToken();
    setSessionUnavailable(false);
    setLoading(false);
    const { user: authenticatedUser, token, organizationId } = await api.auth.login(email.trim().toLowerCase(), password);
    if (generation !== authGeneration.current || storedToken() !== previousToken) throw new Error('Tentativa de login cancelada por alteração de sessão.');
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    localStorage.setItem('authToken', token);
    localStorage.setItem('orgId', organizationId);
    localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(authenticatedUser));
    setUser(authenticatedUser);
  };

  const signUp = async () => {
    throw new Error('Cadastro self-service não está disponível neste ambiente.');
  };

  const signOut = async () => {
    ++authGeneration.current;
    const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || localStorage.getItem('authToken');
    // Clear immediately, before the remote operation can race a newer login.
    clearStoredAuthSession();
    setUser(null);
    setSessionUnavailable(false);
    setLoading(false);
    if (token) {
      try { await api.auth.logout(token); } catch { /* Local session remains cleared. */ }
    }
  };

  const resetPassword = async (email: string) => {
    await api.auth.requestPasswordReset(email);
  };

  const applyPasswordReset = async (token: string, password: string) => {
    await api.auth.resetPassword(token, password, password);
  };

  const updateProfile = async (data: { name?: string; avatar?: string }) => {
    setUser((currentUser) => {
      if (!currentUser) {
        return currentUser;
      }

      const nextUser = {
        ...currentUser,
        ...data
      };

      localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(nextUser));
      return nextUser;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionUnavailable,
        retrySession,
        signIn,
        signUp,
        signOut,
        resetPassword,
        applyPasswordReset,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
