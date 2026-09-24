/* ─── ROUND 23 · G1 · THE ROUTE IS A CALLER, AND IT MINTS THE SESSION ───────
   `src/server/acts/joinPantara.ts` writes the member. The session is the one
   thing an act may not own — it is what makes a viewer, and rule 2 says an act
   READS the viewer — so the token and the cookie are here.

   ⛔ AND THIS ROUTE IS IN `lib/public.ts`'s CLOSED SET, which round 22's `E1`
   found the hard way: a cookieless POST to a route the set had not been told
   about is REDIRECTED to the front door, which returns 200. */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { joinPantara } from "@/server/acts/joinPantara";

import { no } from "@/app/api/_answer";
import { open, COOKIE, TTL_DAYS } from "@/lib/db/session";
import { within, sourceOf } from "@/lib/db/limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "unreadable" }, { status: 400 }); }

  /* ⛔ ROUND 27 · K5 · AND THE CAP. *`join` is the one that matters on a
     forwardable link: a thousand beta members is a thousand joins in total, not
     a thousand from one machine in an hour.* **`lib/db/limit.ts`'s caps carry
     the argument for each number.** */
  const gate = await within("join", String(b.email ?? ""), sourceOf(req));
  if (!gate.ok) return NextResponse.json({ error: gate.says, after: gate.after }, { status: 429 });

  const out = await joinPantara({
    handle: String(b.handle ?? ""),
    /* ⛔ ROUND 25 · J3 · AND THE CREDENTIAL. *Neither is optional and both are
       checked again inside the act — a route is a caller, and a caller's
       validation is one a new caller forgets.* */
    email: b.email, password: b.password,
    kind: b.kind, picked: b.picked, capital: b.capital,
    consent: (b.consent ?? {}) as { record?: string; card?: string; contact?: string },
    /* ⛔ ROUND 27 · K5 · the token from the link. */
    invite: b.invite,
  });
  if (!out.ok) return no(out);

  const handle = String((out.shows as { handle: string }).handle);
  const token = await open(handle);
  if (!token) return NextResponse.json({ error: "the member was written but the session was not" }, { status: 500 });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: TTL_DAYS * 86400,
  });
  /* ⛔ ROUND 30 · M3 · THE SENTENCE AND THE WAY ON TRAVEL WITH IT. *This
     returned `out.shows` alone — `{handle, id}` — dropping BOTH the act's
     `says` and its `/verify` href, so the funnel had nothing to show and
     nowhere to send anybody.* **Rule 4: an act returns what the surface should
     now show, and a caller that keeps only the ids has thrown that away.** */
  return NextResponse.json({ ...(out.shows ?? {}), says: out.says, href: out.href });
}
