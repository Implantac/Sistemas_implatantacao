export type PortalProjectProfile = {
  clientId: string | null;
  projectScope: string;
  projectIds: string[];
  profile: string;
};

/** Select only grants that apply to this exact project; never borrow a role from another client. */
export function resolvePortalProjectProfile(
  profiles: PortalProjectProfile[], projectId: string, clientId: string | null
): string | null {
  const priority = ['client_admin', 'client_manager', 'client_user'];
  const matching = profiles.filter((grant) => {
    const sameClient = Boolean(grant.clientId && clientId && grant.clientId === clientId);
    if (grant.projectScope === 'client') return sameClient;
    if (grant.projectScope === 'assigned_projects') {
      return (!grant.clientId || sameClient) && grant.projectIds.includes(projectId);
    }
    return false;
  }).map((grant) => grant.profile).filter((profile) => priority.includes(profile));
  return matching.sort((a, b) => priority.indexOf(a) - priority.indexOf(b))[0] || null;
}
