/* ─── ROUND 23 · G1 · THE ROUTE IS A CALLER ─────────────────────────────────
   The statement, the guard, the names a post carries and the refusal all live
   in `src/server/acts/sayOnWire.ts`. One seam, and exactly one way to write. */
import { NextResponse } from "next/server";
import { sayOnWire } from "@/server/acts/sayOnWire";
import { statusOf } from "@/server/acts/_shape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "unreadable" }, { status: 400 }); }

  const out = await sayOnWire({
    act: String(b.act ?? ""), body: String(b.body ?? ""),
    deferred: b.deferred ? String(b.deferred) : undefined,
    audience: b.audience ? String(b.audience) : undefined,
    parent: b.parent ? String(b.parent) : undefined,
  });
  /* ⚑ THE STATUS IS THE ACT'S OWN VERDICT. A refusal that names round 23 is a
     403 and a refusal about the record is a 400 — the sentence decides, because
     the sentence is the thing the member reads. */
  if (!out.ok)
    return NextResponse.json({ error: out.says }, { status: statusOf(out.why) });
  return NextResponse.json(out.shows);
}
