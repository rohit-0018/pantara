// The ONE list of routes that render with no session (SPEC §Security · U2, §Signed out · U1).
// Read by src/proxy.ts, the root layout, and tests. Prefix entries end with "/".
export const PUBLIC_ROUTES = [
  "/", // Home sends a stranger to /welcome itself; gated here it showed a sign-in form instead of what Pantara is (SPEC §Signed out · 1)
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
  "/with/", // a pair page both sides opened to anyone reads signed out; the page itself sends a stranger to sign in otherwise (25 T-15)
  "/invite/",
  "/undo-email/", // the old address's "this wasn't me" link works signed out: the link is the proof (26 N-4)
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

/** One job's page, never /jobs/new or an edit: the market is public, so a public job reads signed out and only acting is gated
 *  (SPEC §Signed out · 2; the page itself 404s or gates anything not public). */
export const PUBLIC_PATTERNS = [/^\/jobs\/J-[A-Z0-9]{2,8}$/i] as const;

export function isPublic(pathname: string): boolean {
  if (PUBLIC_PATTERNS.some((p) => p.test(pathname))) return true;
  for (const r of PUBLIC_ROUTES) {
    if (r === "/") { if (pathname === "/") return true; } // the root alone, never a prefix of every path
    else if (r.endsWith("/")) { if (pathname === r.slice(0, -1) || pathname.startsWith(r)) return true; }
    else if (pathname === r) return true;
  }
  return false;
}

export const SESSION_COOKIE = "pantara.session";
/** The private page a request asked for, set by the proxy on requests that carry a session cookie. */
export const PATH_HEADER = "x-pantara-path";
