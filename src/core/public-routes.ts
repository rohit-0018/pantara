// The ONE list of routes that render with no session (SPEC §Security · U2, §Signed out · U1).
// Read by src/proxy.ts, the root layout, and tests. Prefix entries end with "/".
export const PUBLIC_ROUTES = [
  "/welcome",
  "/join",
  "/enter",
  "/enter/second",
  "/verify",
  "/forgot",
  "/reset",
  "/help",
  "/promises",
  "/directory",
  "/market",
  "/record/",
  "/c/",
  "/invite/",
  "/f/",
  "/api/health",
  "/api/auth/",
  "/api/webhooks/",
  "/api/internal/",
  "/opengraph-image",
  "/icon.svg",
  "/robots.txt",
  "/sitemap.xml",
] as const;

/** A return path is a path on this site or nothing: never a scheme, never protocol-relative, never a header-breaking character (SPEC §Security · 2). */
export function safePath(to: string | null | undefined, fallback = "/"): string {
  if (!to || !to.startsWith("/") || to.startsWith("//") || /[\\\r\n]/.test(to) || to.length > 500) return fallback;
  return to;
}

export function isPublic(pathname: string): boolean {
  for (const r of PUBLIC_ROUTES) {
    if (r.endsWith("/")) { if (pathname === r.slice(0, -1) || pathname.startsWith(r)) return true; }
    else if (pathname === r) return true;
  }
  return false;
}

export const SESSION_COOKIE = "pantara.session";
/** The private page a request asked for, set by the proxy on requests that carry a session cookie. */
export const PATH_HEADER = "x-pantara-path";
