// The request gate: a redirect layer only, never the security boundary (design/03 §Request lifecycle). It also writes each response's
// Content-Security-Policy, with a nonce made for that request alone (25 I-2).
import { NextResponse, type NextRequest } from "next/server";
import { isPublic, isPrivate, SESSION_COOKIE, PATH_HEADER, URL_HEADER } from "./core/public-routes";
import { isDevBuild as dev } from "./core/env";
import { PREVIEW_CSP, PREVIEW_PATH } from "./core/engine/html";

/** GIPHY's media host: the job cards' GIFs and their stills. */
const GIPHY_MEDIA = "https://media.giphy.com";

/** Scripts run only with this request's nonce, which Next reads from the request's CSP header and puts on every script it writes;
 *  'strict-dynamic' lets those load Next's own chunks. No 'unsafe-inline' for scripts, so an injected <script> or handler would not run
 *  (25 I-2). Styles keep 'unsafe-inline': React and motion write style attributes, which a nonce cannot cover. Card checkout opens on
 *  Stripe's page, so only its JS and frames are allowed. A job card's GIF (jobs/ui/card-bg, user 2026-11-28) is shown from GIPHY, never
 *  copied here: its media host may serve pictures and video only, nothing that runs. */
export function contentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'", "base-uri 'self'", "frame-ancestors 'none'", "form-action 'self'", `img-src 'self' data: blob: ${GIPHY_MEDIA}`, `media-src 'self' ${GIPHY_MEDIA}`, "font-src 'self' data:",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""} https://js.stripe.com`,
    "style-src 'self' 'unsafe-inline'", "connect-src 'self' https://api.stripe.com", "frame-src 'self' https://js.stripe.com https://checkout.stripe.com", "object-src 'none'",
  ].join("; ");
}

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const nonce = btoa(crypto.randomUUID());
  const policy = contentSecurityPolicy(nonce);
  const forward = new Headers(req.headers);
  // every x-pantara-* header is the gate's own: one the caller sent never reaches the app, on any branch (28 K-3)
  for (const k of [...forward.keys()]) if (k.startsWith("x-pantara-")) forward.delete(k);
  forward.set("content-security-policy", policy); // read by Next's renderer for the nonce, never sent on
  forward.set(URL_HEADER, pathname); // Not found names what it did not find (26 V-22)
  const pass = () => {
    const res = NextResponse.next({ request: { headers: forward } });
    res.headers.set("Content-Security-Policy", PREVIEW_PATH.test(pathname) ? PREVIEW_CSP : policy); // a website preview carries its own, stricter one
    return res;
  };
  if (isPublic(pathname) || !isPrivate(pathname)) return pass(); // an unknown address is Not found, not a sign-in wall (26 V-19)
  if (req.cookies.get(SESSION_COOKIE)?.value) {
    // a cookie is not a session: it may have been ended elsewhere. The page's address goes along (set here, so never the caller's) for
    // the member template to send a stale cookie to sign in and back, rather than to "Not found" (design/22 A19)
    const q = new URLSearchParams(search);
    q.delete("_rsc"); // a client navigation's cache key, not part of the address
    forward.set(PATH_HEADER, `${pathname}${q.size ? `?${q}` : ""}`);
    return pass();
  }
  const to = `${pathname}${search}`;
  const url = req.nextUrl.clone();
  url.pathname = "/enter";
  url.search = `?to=${encodeURIComponent(to)}`;
  const away = NextResponse.redirect(url);
  away.headers.set("Content-Security-Policy", policy); // every response the gate writes carries the policy, the sign-in redirect too (28 K-3)
  return away;
}

// only Next's own built files are skipped. An address that merely ends like a file (/jobs/x.png) is an app route and gets the gate and
// its CSP like any page (28 K-3); the app has no public/ folder, and its icons and fonts are served from /_next/static
export const config = {
  matcher: ["/((?!_next/static|_next/image|card-bg/|favicon.ico$).*)"],
};
