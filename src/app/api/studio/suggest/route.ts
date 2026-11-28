// GET /api/studio/suggest?q= — the Studio's typeahead (design/29): what the agent can do, and the companies, jobs, fields, trades and
// earlier asks the words so far point at, each what this person may see. No model, nothing kept, a rate gate per person.
import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { within } from "@/core/rate";
import { suggest } from "@/modules/agent/suggest";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const actor = await viewer();
  if (!actor?.companyId) return NextResponse.json({ items: [] }, { headers: { "cache-control": "no-store" } });
  const gate = await within("agent.suggest", actor.personId);
  if (!gate.ok) return NextResponse.json({ items: [] }, { status: 429 });
  const u = new URL(req.url).searchParams;
  const items = await suggest(u.get("q") ?? "", actor, 8, { slash: u.get("slash") === "1", after: u.get("after") === "1" });
  return NextResponse.json({ items }, { headers: { "cache-control": "no-store" } });
}
