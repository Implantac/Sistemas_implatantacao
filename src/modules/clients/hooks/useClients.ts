import { useApiQuery } from '../../../hooks/useApiQuery';
import type { ClientAccount, TenantAccessSnapshot, UserOrganization } from '../../../types';
import { api } from '../../../services/api';
import { resolveOrganizationIdFromSources } from '../../../utils/tenantOrganizationId';

export function useClients(params: {
  organizationId?: string | null;
  activeOrganization?: UserOrganization | null | undefined;
  tenantAccess?: TenantAccessSnapshot | null | undefined;
}) {
  const organizationId = resolveOrganizationIdFromSources({
    organizationId: params.organizationId,
    activeOrganization: params.activeOrganization,
    tenantAccess: params.tenantAccess,
  });

  const enabled = Boolean(organizationId);

  return useApiQuery<ClientAccount[]>(
    ['clients', 'list', { organizationId }],
    () => api.platform.getClients(organizationId as string),
    {
      enabled,
    }
  );
}






