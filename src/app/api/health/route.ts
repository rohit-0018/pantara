import { NextResponse } from "next/server";
import { sql } from "kysely";
import { db } from "@/core/db/client";

export const dynamic = "force-dynamic";

/** Explicit about the database: never an empty list reading as "fine" (SPEC §Administration · U2). */
export async function GET() {
  try {
    await sql`select 1`.execute(db());
    return NextResponse.json({ ok: true, db: "reachable" });
  } catch (e) {
    return NextResponse.json({ ok: false, db: "unreachable", error: e instanceof Error ? e.message.slice(0, 200) : "unknown" }, { status: 503 });
  }
}
