// A state-changing request to a route handler comes from Pantara's own pages: the browser's Origin names this host. Server actions get
// this check from Next; a route handler that writes (the Studio's turn, design/29) asks for it here. A request with no Origin at all is
// refused too: every browser that sends cookies on a cross-site POST also sends Origin.
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try { return !!host && new URL(origin).host === host; } catch { return false; }
}
