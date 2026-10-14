/* ─── ROUND 25 · J4/J5 · THE ROUTE MINTS THE SESSION, AND THE DOOR POSTS HERE ─

   > # ⛔ **THE DOOR'S FIRST VERSION WAS A SERVER ACTION AND THE COOKIE NEVER REACHED THE BROWSER.**
   > *Driven: `POST /enter` answered 200, the action set the cookie and
   > redirected to `/`, and the very next line of the log is `GET /welcome` —
   > the middleware turning a cookieless request round.* **`/api/join` has set a
   > session from a Route Handler since round 22 and has never once lost one.**
   ⚑ **SO THE DOOR IS A PLAIN `<form method="post">` TO THIS ROUTE**, which also
   means it works with scripting off — the way IN to a product had better.

   ⛔ **IT IS PUBLIC, AND `lib/public.ts` SAYS SO.** *`E1` paid for the other
   answer: a cookieless POST to a route the set had not been told about is
   REDIRECTED to the front door, which returns 200 — so `fetch` reports `ok` and
   the caller believes it worked.*                                          */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { whoOwns } from "@/lib/db/credentials";
import { open, COOKIE, TTL_DAYS } from "@/lib/db/session";
import { within, sourceOf } from "@/lib/db/limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** a form post, so it carries `application/x-www-form-urlencoded`. */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const email = String(form?.get("email") ?? "");
  const password = String(form?.get("password") ?? "");
  /* ─── ⛔ ROUND 29 · N1 · THE DESTINATION IS A PATH ON THIS SITE OR IT IS "/" ──
     > # ⛔ **`:52` RESOLVES THIS WITH `new URL(to, req.url)`, AND THAT IS AN OPEN REDIRECT FOR ANY `to` THAT IS ABSOLUTE.**
     > *`https://evil.test/x` resolves to itself; so does the protocol-relative
     > `//evil.test/x`, because `new URL("//evil.test/x", "http://host")` keeps
     > only the scheme.* **A sign-in door that forwards to anywhere is how a
     > credential page ends up hosted on somebody else's domain.**
     ⚑ **IT WAS UNREACHABLE UNTIL THIS ROW AND THAT IS NOT A DEFENCE.** *`N1`
     gives `/enter` its first inbound link from the public front page and hands
     it a `to` from the address bar — this round is the one that makes the hole
     reachable, so this round closes it.*
     ⛔ **THE TEST IS THE SHAPE, NOT A HOST LIST:** one leading slash, and the
     second character may not be another slash or a backslash. *A host allow-list
     is a second home for the address `scripts/_base.mjs` already derives.* */
  const asked = String(form?.get("to") ?? "/") || "/";
  const to = /^\/(?![/\\])/.test(asked) ? asked : "/";
  const back = new URL(`/enter?no=1&to=${encodeURIComponent(to)}`, req.url);

  /* ⛔ ROUND 27 · K5 · THE CAP, AND THE REFUSAL GOES BACK THE SAME WAY EVERY
     OTHER ONE DOES. *A door with no limit is a password guesser's door, and
     this one has always answered the same sentence for both halves — which is
     exactly what makes grinding it worth somebody's time.* */
  const gate = await within("signin", email, sourceOf(req));
  if (!gate.ok) return NextResponse.redirect(new URL(`/enter?slow=1&to=${encodeURIComponent(to)}`, req.url), 303);

  const out = await whoOwns(email, password);
  /* ⛔ 303, NOT 302. *A 302 after a POST leaves some clients repeating the POST
     on the redirect; 303 says "go and GET this instead", which is what a form
     submit means.* */
  if (!out.ok) return NextResponse.redirect(back, 303);

  const token = await open(out.who.handle);
  if (!token) return NextResponse.redirect(back, 303);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: TTL_DAYS * 86400,
  });
  /* ⛔ AN UNVERIFIED ACCOUNT SIGNS IN AND LANDS WHERE IT WAS GOING. *`J3`: a
     check stops an ACT, never a READ.* */
  return NextResponse.redirect(new URL(to, req.url), 303);
}
