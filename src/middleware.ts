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
  /* ─── ⛔ ROUND 29 · N1 · AND THE DOOR TURNS AWAY SOMEBODY ALREADY INSIDE ───
     > # ⛔ **THE PAGE-LEVEL GUARD WAS WRITTEN FIRST AND THE PRODUCT ANSWERED 200 WITH THE SIGN-IN FORM ON IT.**
     > *Driven: `redirect()` inside `app/enter/page.tsx` emitted*
     > `<meta http-equiv="refresh" content="1;url=/market">` *inside a **200** —
     > because `redirect` in a STREAMING context emits a client-side meta tag
     > rather than an HTTP status.* **`node_modules/next/dist/docs/01-app/
     > 03-api-reference/04-functions/redirect.md` says so in its second
     > paragraph, and names this fix in its last: "if you'd like to redirect
     > before the render process, use Proxy".**
     > ⛔ **AND THE ONE-SECOND DELAY IS THE REAL FAULT, NOT THE STATUS CODE:** a
     > member already signed in was shown a form asking them to prove what the
     > cookie in the request already proves, for a second, before it jumped.
     > *`CLAUDE.md` rule 1 — every surface is complete and correct AT REST.*

     ⚑ **AND IT IS THE SYMMETRY THIS FILE ALREADY HAD HALF OF.** *A request with
     no cookie is turned away from a private route, here, before any render. A
     request WITH one was walked into the sign-in form.* **Same rule, other
     direction, same place.**
     ⛔ *`to` is read from the query and must be a path on this site — the same
     test `/enter` and `/api/signin` apply, because this is the third place the
     destination is handled and the first two would never see it.* */
  /* ⛔ AND IT DOES NOT FIRE WHEN THE DOOR HAS SOMETHING TO SAY. *Driven: `npm
     run lock` went RED on the commit that added this guard — "the sign-in door
     does not say what the cap did".* **`/enter` is where three refusals are
     rendered — `no=1` a wrong pair, `slow=1` the per-address cap, `reset=<n>`
     the password changed — and a caller who still holds a cookie was being
     redirected away before they could read any of them.**
     ⚑ *A live cookie does not make "that address and that password do not go
     together" irrelevant: the person at the keyboard may be signing in as
     somebody else on a shared machine, and the cap fires on the ADDRESS, not on
     the session.* **The guard is for a member who wandered to the door with
     nothing to read, and only for them.** */
  const saying = ["no", "slow", "reset"].some((k) => req.nextUrl.searchParams.has(k));
  if (pathname === "/enter" && !saying && req.cookies.get(COOKIE)) {
    const asked = req.nextUrl.searchParams.get("to") ?? "/";
    const on_ = req.nextUrl.clone();
    on_.pathname = /^\/(?![/\\])/.test(asked) ? asked : "/";
    on_.search = "";
    return NextResponse.redirect(on_);
  }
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
