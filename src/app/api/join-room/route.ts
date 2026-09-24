/* ─── ROUND 28 · L2 · THE JOIN, AS A CALLER ────────────────────────────────
   ⛔ **IT EXISTS SO THE SERVER-SIDE GUARD IS ASSERTABLE, and `27 K5`'s
   `/api/invite` was added for the same reason.** *Driven: removing the bar
   check from `joinSociety` changed nothing the drive could see, because the
   PAGE hides the join control when the bar is not met — so the gate was
   testing the surface's refusal and calling it the server's.*
   ⚑ **A ROW SAYING "checks the bar server-side" NEEDS A DOOR THAT DOES NOT GO
   THROUGH THE SURFACE**, or the claim is untestable by construction.
   ⛔ **NOT PUBLIC.** *It is not in `lib/public.ts`'s set, so a cookieless
   request is turned round by the middleware, and the act's own guards run
   regardless.*                                                             */
import { NextResponse } from "next/server";
import { joinSociety } from "@/server/acts/joinSociety";
import { statusOf } from "@/server/acts/_shape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const out = await joinSociety(String(b.society ?? ""));
  return out.ok
    ? NextResponse.json({ ok: true, ...(out.shows ?? {}) })
    : NextResponse.json({ ok: false, error: out.says }, { status: statusOf(out.why) });
}
