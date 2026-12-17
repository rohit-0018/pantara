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
  "/premium", // what each plan costs and includes, read before joining; choosing one needs an owner signed in (status report 2026-12-11, B13)
  "/support", // goes to Help
  "/faucet", // test USDC and ETH for trying the escrow on Arbitrum Sepolia; closed unless a faucet key is set (ADR-016)
  "/directory",
  "/market",
  "/record/",
  "/c/",
  "/wire/", // the public feed reads signed out; posting, replying, liking and following ask to sign in (Scope p8 "a public feed"; Spec l.365)
  "/with/",
  "/r/", // an AI-answers report shared by its company by link only (seo.shareRun); private until shared
  "/p/", // a piece Pantara AI made, shared by its company by link only (studio.shareWork, owner 2026-11-28); private until shared // a pair page both sides opened to anyone reads signed out; the page itself sends a stranger to sign in otherwise (25 T-15)
  "/invite/",
  "/supplier/", // a supplier invited by email to do one job (Checklist 55): the page sends a stranger to Join with its address kept
  "/undo-email/", // the old address's "this wasn't me" link works signed out: the link and a password the account had are the proof (26 N-4, 28 K-1)
  "/f/",
  "/shared/", // a result its owner shared by link: a business check, a website's check, a finished milestone (Part 5 item 74); private until shared
  "/api/health",
  "/api/v1/", // the way in for other AI tools (Part 5 item 75): each route checks its own key; the description itself is public
  "/api/activity", // the page and click beacon (design/41): a signed-out visit is counted too, with no person (prod 2026-12-01: it was sent to sign in)
  "/api/handle", // the live "is this handle free?" on Join, before anyone has an account (client call 2026-10-19, item 23)
  "/api/auth/",
  "/api/photo", // a person's LinkedIn photo on their public record, signed when they chose it (0166)
  "/api/webhooks/",
  "/api/internal/",
  "/opengraph-image",
  "/icon.svg",
  "/robots.txt",
  "/sitemap.xml",
] as const;

/** A return path is a path on this site or nothing: never a scheme, never protocol-relative, never a header-breaking character (SPEC §Security · 2). */
export function safePath(to: string | null | undefined, fallback = "/"): string {
  if (!to || !to.startsWith("/") || to.startsWith("//") || /[\\\x00-\x1f\x7f]/.test(to) || to.length > 500) return fallback;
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

/** The first segment of every route that needs a session. An address under none of them and not public is not a page at all: it
 *  renders Not found, signed out too, rather than a sign-in wall in front of nothing (26 V-19). A test holds this to src/app. */
export const PRIVATE_SEGMENTS = ["assistant", "capital", "contacts", "directory", "inbox", "jobs", "life", "market", "money", "network", "notifications", "premium", "prices", "projects", "race", "record", "search", "seo", "settings", "societies", "start", "studio", "trust", "vouches", "wire", "with", "work", "ops", "api", "n", "call"] as const;

/** Whether an address could be a private page: its first segment is one of PRIVATE_SEGMENTS. */
export function isPrivate(pathname: string): boolean {
  const first = pathname.split("/")[1] ?? "";
  return (PRIVATE_SEGMENTS as readonly string[]).includes(first);
}

export const SESSION_COOKIE = "pantara.session";
/** The private page a request asked for, set by the proxy on requests that carry a session cookie. */
export const PATH_HEADER = "x-pantara-path";
/** The address of every request, set by the proxy (never the caller's), so Not found can say what was not found (26 V-22). */
export const URL_HEADER = "x-pantara-url";

/** What an address asked for, in words, for Not found: "job J-ZZZZZZZ", "the record @no-such-handle" (26 V-22). */
export function askedFor(pathname: string): { what: string; key: string | null } {
  const [, a = "", b, c] = pathname.split("/").map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  const key = (v: string | undefined) => (v && v.length <= 60 ? v : null);
  if (a === "jobs" && b && b !== "new") return { what: "job", key: key(b) };
  if (a === "record" && b) return { what: c === "history" ? "record history for" : "record", key: key(b) && `@${b}` };
  if (a === "money" && b === "invoices" && c) return { what: "invoice", key: key(c) };
  if (a === "projects" && b) return { what: "project", key: key(b) };
  if (a === "societies" && b) return { what: "society", key: key(b) };
  if (a === "with" && b) return { what: "pair page with", key: key(b) && `@${b}` };
  if (a === "c" && b) return { what: "credential", key: null };
  if (a === "invite" && b) return { what: "invitation", key: null };
  if (a === "supplier" && b) return { what: "supplier invitation", key: null };
  if (a === "wire" && b) return { what: "Wire post", key: null };
  if ((a === "inbox" || a === "assistant") && b) return { what: "conversation", key: null };
  if (a === "studio" && b) return { what: "Studio plan", key: null };
  if (a === "ops" && b === "members" && c) return { what: "company", key: key(c) };
  return { what: "page", key: null };
}
