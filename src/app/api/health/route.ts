import { NextResponse } from "next/server";
import { dbReachable } from "@/modules/admin/queries";
import { recordFault } from "@/core/faults";

export const dynamic = "force-dynamic";

/** Explicit about the database: never an empty list reading as "fine" (SPEC §Administration · U2). */
export async function GET() {
  const r = await dbReachable();
  if (r.ok) return NextResponse.json({ ok: true, db: "reachable", ms: r.ms });
  const code = await recordFault({ route: "api/health", message: r.error }); // the detail goes to /ops/faults, the public gets a code
  return NextResponse.json({ ok: false, db: "unreachable", code }, { status: 503 });
}
