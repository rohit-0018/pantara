// The request gate: a redirect layer only, never the security boundary (design/03 §Request lifecycle).
import { NextResponse, type NextRequest } from "next/server";
import { isPublic, SESSION_COOKIE } from "./core/public-routes";

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();
  if (req.cookies.get(SESSION_COOKIE)?.value) return NextResponse.next();
  const to = `${pathname}${search}`;
  const url = req.nextUrl.clone();
  url.pathname = "/enter";
  url.search = `?to=${encodeURIComponent(to)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|woff2?|ttf)$).*)"],
};
