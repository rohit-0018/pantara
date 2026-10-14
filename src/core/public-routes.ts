// The ONE list of routes that render with no session (SPEC §Security · U2, §Signed out · U1).
// Read by src/proxy.ts, the root layout, and tests. Prefix entries end with "/".
export const PUBLIC_ROUTES = [
  "/welcome",
  "/join",
  "/enter",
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

export function isPublic(pathname: string): boolean {
  for (const r of PUBLIC_ROUTES) {
    if (r.endsWith("/")) { if (pathname === r.slice(0, -1) || pathname.startsWith(r)) return true; }
    else if (pathname === r) return true;
  }
  return false;
}

export const SESSION_COOKIE = "pantara.session";
