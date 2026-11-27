import { useEffect, useState } from 'react';

type StoredAuthUser = {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  companyId?: string;
  organizationId?: string;
};

const AUTH_USER_STORAGE_KEY = 'authUser';
const AUTH_USER_UPDATED_EVENT = 'auth-user-updated';
const UUID_PATTERN = /^[0-9a-fA-F-]{36}$/;

const isUuid = (value?: string): value is string => Boolean(value && UUID_PATTERN.test(value));

export const updateStoredAuthUser = (updater: (current: StoredAuthUser | null) => StoredAuthUser | null) => {
  const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
  let current: StoredAuthUser | null = null;

  if (raw) {
    try {
      current = JSON.parse(raw) as StoredAuthUser;
    } catch {
      current = null;
    }
  }

  const next = updater(current);
  if (!next) {
    localStorage.removeItem(AUTH_USER_STORAGE_KEY);
  } else {
    localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(next));
  }

  window.dispatchEvent(new Event(AUTH_USER_UPDATED_EVENT));
};

export const useTenantContext = () => {
  const [authUser, setAuthUser] = useState<StoredAuthUser | null>(null);

  useEffect(() => {
    const loadUser = () => {
      const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
      if (!raw) {
        setAuthUser(null);
        return;
      }

      try {
        setAuthUser(JSON.parse(raw) as StoredAuthUser);
      } catch {
        setAuthUser(null);
      }
    };

    loadUser();
    window.addEventListener('storage', loadUser);
    window.addEventListener(AUTH_USER_UPDATED_EVENT, loadUser);
    return () => {
      window.removeEventListener('storage', loadUser);
      window.removeEventListener(AUTH_USER_UPDATED_EVENT, loadUser);
    };
  }, []);

  // A legacy company ID is not an organization identity and must not be
  // substituted for the organization carried by the authenticated session.
  const organizationId = isUuid(authUser?.organizationId) ? authUser.organizationId : '';

  return {
    authUser,
    organizationId,
    companyId: authUser?.companyId || '',
    userId: authUser?.id || '',
  };
};
