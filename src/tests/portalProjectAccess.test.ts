import { describe, expect, it } from 'vitest';
import { resolvePortalProjectProfile } from '../utils/portalProjectAccess';

describe('project-specific portal grants', () => {
  const grants = [
    { clientId: 'a', projectScope: 'client', projectIds: [], profile: 'client_admin' },
    { clientId: 'b', projectScope: 'assigned_projects', projectIds: ['p1'], profile: 'client_user' },
  ];
  it('never borrows a privileged role from another client', () => {
    expect(resolvePortalProjectProfile(grants, 'p1', 'b')).toBe('client_user');
  });
  it('does not grant client-wide access from assigned-project scope', () => {
    expect(resolvePortalProjectProfile(grants, 'p2', 'b')).toBeNull();
  });
  it('rejects a project assigned under a different client', () => {
    expect(resolvePortalProjectProfile(grants, 'p1', 'c')).toBeNull();
  });
  it('allows matching client-wide access', () => {
    expect(resolvePortalProjectProfile(grants, 'p3', 'a')).toBe('client_admin');
  });
  it('fails closed on unknown scope or profile', () => {
    expect(resolvePortalProjectProfile([{ clientId: 'a', projectScope: 'other', projectIds: [], profile: 'client_admin' }], 'p', 'a')).toBeNull();
    expect(resolvePortalProjectProfile([{ clientId: 'a', projectScope: 'client', projectIds: [], profile: 'other' }], 'p', 'a')).toBeNull();
  });
});
