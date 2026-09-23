/* ─── ROUND 21 · D4 · ONE RULE, ONE LIST ────────────────────────────────────

   ⛔ **EVERY ROUTE REQUIRES A SESSION; A REQUEST WITHOUT ONE GOES TO THE FRONT
   DOOR — EXCEPT `lib/public.ts`'s closed set.** *Never a per-route judgement.*

   ⚑ **IT CHECKS FOR THE COOKIE AND NOT FOR THE ROW, DELIBERATELY.** Middleware
   runs on the edge runtime where PGlite cannot go, and a database read here
   would put the spine on every request including static assets. **The COOKIE
   decides whether you are sent to the door; the ROW decides who you are** —
   `lib/db/session.ts`, on the server, per surface. *A forged cookie gets you
   past this line and then resolves to nobody, which is the correct order: this
   is a router, not an authenticator.*

   ⛔ **AND THE GATES GET A SESSION IN THIS SAME ROW, WHICH IS WHY THE ROW DOES
   NOT BREAK THEM.** *Driven before it landed: nine scripts open a browser
   context and NOT ONE carries a cookie — `grep -rl "storageState\|addCookies"
   scripts/*.mjs` returned **zero**.* **So on the day this rule became true,
   every gate would have redirected to the front door and measured THAT — and
   it would have read as a product fault rather than a harness one.**
   `scripts/_base.mjs` now mints a session and every browser context carries it.
                                                                             */
import { NextResponse, type NextRequest } from "next/server";
import { isPublic, COOKIE } from "@/lib/public";

/* ⛔ ROUND 25 · J5 · AND IT TELLS THE APP WHICH PATH THIS IS. *The layout has
   to run the half of the check that needs the database — a cookie whose row is
   gone — and a layout cannot see the path.* **One header, set once, read once;
   the alternative was the layout redirecting `/welcome` to itself, which is
   what `npm run out` found in one run: `ERR_TOO_MANY_REDIRECTS`.** */
export const PATH_HEADER = "x-pantara-path";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const on = () => {
    const h = new Headers(req.headers);
    h.set(PATH_HEADER, pathname);
    return NextResponse.next({ request: { headers: h } });
  };
  if (isPublic(pathname)) return on();
  if (req.cookies.get(COOKIE)) return on();

  const to = req.nextUrl.clone();
  to.pathname = "/welcome";
  /* ⚑ WHERE THEY WERE GOING IS KEPT, so signing in returns them to it rather
     than to the door they never wanted. */
  to.search = pathname === "/" ? "" : `?to=${encodeURIComponent(pathname)}`;
  return NextResponse.redirect(to);
}

export const config = {
  /* everything except Next's own assets — a rule that exempted a route would
     be the per-route judgement `lib/public.ts` exists to prevent. */
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico|webp|woff2?)$).*)"],
};
