import type { TenantAccessSnapshot, UserOrganization } from '../types';

export type OrganizationIdSource = {
  tenantAccess?: TenantAccessSnapshot | null;
  activeOrganization?: UserOrganization | null | undefined;
  organizationId?: string | null | undefined;
};

function normalizeOrganizationId(value: unknown): string | undefined {
  if (!value) return undefined;
  const normalized = String(value).trim();
  return normalized.length > 0 ? normalized : undefined;
}

/**
 * Resolve organizationId de forma padronizada e segura (sem requests com undefined).
 */
export function resolveOrganizationIdFromSources(sources: OrganizationIdSource): string | undefined {
  const fromActiveOrg = normalizeOrganizationId(sources.activeOrganization?.organizationId);
  if (fromActiveOrg) return fromActiveOrg;

  const fromTenantAccess = normalizeOrganizationId(sources.tenantAccess?.organizationId);
  if (fromTenantAccess) return fromTenantAccess;

  const fromExplicit = normalizeOrganizationId(sources.organizationId);
  if (fromExplicit) return fromExplicit;

  return undefined;
}

