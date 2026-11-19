import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../services/api';
import {
  AUTH_TOKEN_STORAGE_KEY,
  AUTH_USER_STORAGE_KEY,
  clearStoredAuthSession,
  isValidJwtFormat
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

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      const legacyToken = localStorage.getItem('authToken') || localStorage.getItem('auth_token');
      const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || legacyToken;
      const savedUser = localStorage.getItem(AUTH_USER_STORAGE_KEY);

      // Alguns ambientes/refresh tokens podem não bater estritamente com o formato JWT.
      // Evita limpar sessão e chamar /auth/me com token inválido.
      if (!token) {
        if (token) {
          clearStoredAuthSession();
        }
        setLoading(false);
        return;
      }

      try {
        const me = await api.auth.me(token);
        setUser(me);
        if (legacyToken && !localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)) {
          localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, legacyToken);
        }
        if (me.organizationId) {
          localStorage.setItem('orgId', me.organizationId);
        }
        localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(me));
      } catch {
        clearStoredAuthSession();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    void restoreSession();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { user: authenticatedUser, token, organizationId } = await api.auth.login(email.trim().toLowerCase(), password);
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
    const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || localStorage.getItem('authToken');

    if (token) {
      try {
        await api.auth.logout(token);
      } catch {
        // Ignora falhas remotas e limpa a sessão local mesmo assim.
      }
    }

    clearStoredAuthSession();
    setUser(null);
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
