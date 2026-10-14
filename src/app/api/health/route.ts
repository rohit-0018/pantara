import { NextResponse } from "next/server";
import { dbReachable } from "@/modules/admin/queries";

export const dynamic = "force-dynamic";

/** Explicit about the database: never an empty list reading as "fine" (SPEC §Administration · U2). */
export async function GET() {
  const r = await dbReachable();
  if (r.ok) return NextResponse.json({ ok: true, db: "reachable", ms: r.ms });
  return NextResponse.json({ ok: false, db: "unreachable", error: r.error.slice(0, 200) }, { status: 503 });
}
