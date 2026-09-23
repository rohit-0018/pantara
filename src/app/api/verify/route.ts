/* ─── ROUND 25 · J3 · THE ROUTE IS A CALLER ─────────────────────────────────
   `src/server/acts/verifyEmail.ts` does the work and reads the member from the
   session; this hands it the six digits and returns what it said.
   ⛔ AND IT IS NOT PUBLIC. *The act takes no address — the member comes from the
   session — so a request with no cookie has nothing to verify and the front
   door is the right answer.* */
import { NextResponse } from "next/server";
import { verifyEmail } from "@/server/acts/verifyEmail";
import { statusOf } from "@/server/acts/_shape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "unreadable" }, { status: 400 }); }
  const out = await verifyEmail(String(b.code ?? ""));
  return out.ok
    ? NextResponse.json(out.shows ?? { verified: true })
    : NextResponse.json({ error: out.says }, { status: statusOf(out.why) });
}
