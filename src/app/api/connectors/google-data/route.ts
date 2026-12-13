// "Connect Google" for GEO's first-party data: the company's Search Console and GA4, read-only (GEO spec §9.6, §26). Hidden until
// "first_party" is switched on (core/features.ts).
import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { googleDataPort } from "@/core/ports/google-data";
import { startConnect } from "@/modules/connectors/flow";

export const dynamic = "force-dynamic";
const BACK = "/seo/ai?tab=first-party";

export async function GET() {
  const port = googleDataPort();
  if (!port) return new NextResponse("Not found", { status: 404 });
  const actor = await viewer();
  if (!actor) return NextResponse.redirect(new URL(`/enter?to=${encodeURIComponent(BACK)}`, env().APP_URL), 303);
  // the act checks again; this only spares a trip to Google that would end refused
  if (!actor.companyId || !allowed(actor, "company.edit", null).ok) return NextResponse.redirect(new URL(`${BACK}&google=denied`, env().APP_URL), 303);
  const f = await startConnect(actor.sessionId, BACK, "gdata");
  return NextResponse.redirect(port.authUrl(f.state, f.verifier), 303);
}
