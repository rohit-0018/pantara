/* ─── ROUND 23 · G1 · THE ROUTE IS A CALLER ─────────────────────────────────
   The writable set, the subject clause and the refusal live in
   `src/server/acts/changeAboutYourself.ts`. */
import { NextResponse } from "next/server";
import { changeAboutYourself } from "@/server/acts/changeAboutYourself";
import { statusOf } from "@/server/acts/_shape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "unreadable" }, { status: 400 }); }

  const out = await changeAboutYourself(String(b.field ?? ""), b.value);
  if (!out.ok)
    return NextResponse.json({ error: out.says }, { status: statusOf(out.why) });
  return NextResponse.json(out.shows);
}
