const blocklist = new Map<string, number>();

const CLEANUP_INTERVAL_MS = 15 * 60 * 1000;

setInterval(() => {
  const now = Date.now() / 1000;
  for (const [jti, exp] of blocklist.entries()) {
    if (exp < now) blocklist.delete(jti);
  }
}, CLEANUP_INTERVAL_MS).unref();

export function blockToken(jti: string, exp: number): void {
  blocklist.set(jti, exp);
}

export function isTokenBlocked(jti: string): boolean {
  return blocklist.has(jti);
}
