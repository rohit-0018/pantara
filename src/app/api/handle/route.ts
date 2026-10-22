// GET /api/handle?h=… — is this handle free? The verdict Join and a handle change use themselves (companies/names.ts handleVerdict),
// asked as somebody types (client call 2026-10-19, item 23). Handles are public addresses already, so this says nothing a record page
// does not; the rate gate keeps it from being used to list them quickly.
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { viewer, rateSubject } from "@/core/session";
import { within } from "@/core/rate";
import { handleCheck } from "@/modules/companies/queries";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const h = (new URL(req.url).searchParams.get("h") ?? "").trim().toLowerCase().slice(0, 40);
  const actor = await viewer();
  const gate = await within("handle.check", rateSubject(actor?.personId, await headers()));
  if (!gate.ok) return NextResponse.json({ ok: false, says: gate.says }, { status: 429 });
  // signed in, the company's own handle and its own old ones count as free for it (a handle change), as does person's own handle
  const selfCompany = actor?.companyId ?? null;
  const selfPerson = actor?.personId ?? null;
  const r = await handleCheck(h, selfCompany, selfPerson);
  return NextResponse.json(r.ok ? { ok: true, says: `@${h} is free.` } : { ok: false, says: r.why, try: r.try }, { headers: { "cache-control": "no-store" } });
}
