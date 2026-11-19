import { useApiQuery } from '../../../hooks/useApiQuery';
import type { OperationalDashboardMetrics, TenantAccessSnapshot, UserOrganization } from '../../../types';
import { api } from '../../../services/api';
import { resolveOrganizationIdFromSources } from '../../../utils/tenantOrganizationId';

/**
 * Hook para carregar métricas do dashboard executivo.
 * Importante: remove dependência de DataContext e usa Query por domínio.
 */
export function useDashboardMetrics(params: {
  tenantAccess: TenantAccessSnapshot | null | undefined;
  /** opcional: quando tenantAccess não estiver pronto */
  activeOrganization?: UserOrganization | null | undefined;
}) {
  const organizationId = resolveOrganizationIdFromSources({
    tenantAccess: params.tenantAccess,
    activeOrganization: params.activeOrganization,
  });

  const enabled = Boolean(organizationId);

  return useApiQuery<OperationalDashboardMetrics>(
    ['dashboard', 'metrics', { organizationId }],
    () => api.platform.getDashboardMetrics(organizationId as string),
    {
      enabled,
    }
  );
}



