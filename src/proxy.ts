// The request gate: a redirect layer only, never the security boundary (design/03 §Request lifecycle).
import { NextResponse, type NextRequest } from "next/server";
import { isPublic, SESSION_COOKIE, PATH_HEADER } from "./core/public-routes";

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();
  if (req.cookies.get(SESSION_COOKIE)?.value) {
    // a cookie is not a session: it may have been ended elsewhere. The page's address goes along (set here, so never the caller's) for
    // the member template to send a stale cookie to sign in and back, rather than to "Not found" (design/22 A19)
    const forward = new Headers(req.headers);
    const q = new URLSearchParams(search);
    q.delete("_rsc"); // a client navigation's cache key, not part of the address
    forward.set(PATH_HEADER, `${pathname}${q.size ? `?${q}` : ""}`);
    return NextResponse.next({ request: { headers: forward } });
  }
  const to = `${pathname}${search}`;
  const url = req.nextUrl.clone();
  url.pathname = "/enter";
  url.search = `?to=${encodeURIComponent(to)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|woff2?|ttf)$).*)"],
};
