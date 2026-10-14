/* ─── ROUND 22 · E1 · IS THIS HANDLE YOURS, ASKED AS YOU TYPE ───────────────

   ⛔ **`E1`: "it must be checked for collision AT THE MOMENT OF TYPING, not on
   submit — a funnel that takes eight answers and then refuses the first one is
   the worst failure this surface can have."**

   ⚑ **AND `lib/public.ts` HAS NAMED THIS ROUTE SINCE `D4` AND IT DID NOT
   EXIST.** *The public set is the front door, the join funnel, the sign-in act
   and the handle check — four things, and one of them was a plan.* **A list
   that names a route nobody wrote is the same defect as a rule naming a check
   nobody wrote: it stops anybody looking.**

   ⛔ **IT ASKS BOTH RECORDS.** The identity table holds every member — `D1`
   seeded all 65 — and `MEMBER_BY_HANDLE` is the generated record 65 files still
   read. *A handle free in one and taken in the other is a member who exists
   twice or not at all, and until round 22 moves the attributes, both are true
   at once.*                                                                */
import { NextResponse } from "next/server";
import { sql } from "@/lib/db/pg";
import { readHandle } from "@/lib/handles";
import { MEMBER_BY_HANDLE } from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const h = (new URL(req.url).searchParams.get("h") ?? "").trim().toLowerCase();
  const shape = readHandle(h);
  if (!shape.ok) return NextResponse.json({ ok: false, why: shape.why });

  if (MEMBER_BY_HANDLE[h])
    return NextResponse.json({ ok: false, why: "Taken by a member who is already here — try another." });

  try {
    const rows = await sql<{ n: number }>(`select count(*)::int as n from members where label = $1`, [h]);
    if (rows[0].n) return NextResponse.json({ ok: false, why: "Taken by a member who is already here — try another." });
  } catch {
    /* ⛔ THE RECORD IS UNREACHABLE AND SAYING "FREE" WOULD BE A LIE THE WRITE
       PATH THEN REFUSES. §FOUR: a reader that cannot measure says so — it never
       reports an absence as a pass. */
    return NextResponse.json({ ok: false, why: "The record cannot be reached, so this cannot be checked yet." });
  }

  return NextResponse.json({ ok: true });
}
