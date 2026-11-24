/** Validate the browser-resolved request destination before adding credentials. */
export function assertApiDestination(candidate: string, configuredBase: string): void {
  try {
    const base = new URL(configuredBase, window.location.origin);
    const target = new URL(candidate, window.location.origin);
    const basePath = base.pathname.replace(/\/+$/, '');
    if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password ||
        !['http:', 'https:'].includes(target.protocol) || target.username || target.password ||
        target.origin !== base.origin || /%2f|%5c/i.test(target.pathname) ||
        !(target.pathname === basePath || target.pathname.startsWith(`${basePath}/`))) {
      throw new Error('invalid');
    }
  } catch {
    throw new Error('Destino de API não permitido');
  }
}
