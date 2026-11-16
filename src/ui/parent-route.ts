// Where Back goes when the page was opened directly: the path one level up, with a few places that have no index page (client call 2026-11-07).
const OVERRIDE: Record<string, string> = { "/jobs": "/market", "/record": "/directory", "/money/invoices": "/money?tab=invoices" };

export function parentRoute(path: string): string | null {
  const parts = path.split(/[?#]/)[0]!.split("/").filter(Boolean);
  if (parts.length === 0) return null;
  const up = parts.length === 1 ? "/" : `/${parts.slice(0, -1).join("/")}`;
  return OVERRIDE[up] ?? up;
}
