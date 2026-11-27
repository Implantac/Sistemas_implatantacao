import { useEffect, useMemo, useState } from 'react';
import type { TenantAccessSnapshot } from '../types';
import { api } from '../services/api';
import { useTenantContext } from './useTenantContext';

export const useTenantAccess = (enabled = true) => {
  const { organizationId } = useTenantContext();
  const [access, setAccess] = useState<TenantAccessSnapshot | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setAccess(null);
    const loadAccess = async () => {
      if (!enabled || !organizationId) {
        setAccess(null);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const snapshot = await api.platform.getTenantAccess(organizationId);
        if (active) setAccess(snapshot);
      } catch (error) {
        console.error('Error loading tenant access:', error);
        if (active) setAccess(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadAccess();
    return () => { active = false; };
  }, [organizationId, enabled]);

  const permissionSet = useMemo(() => new Set(access?.permissions ?? []), [access?.permissions]);

  return {
    access,
    loading,
    hasPermission: (permission: string) => permissionSet.has('all') || permissionSet.has(permission),
    role: access?.role,
  };
};
