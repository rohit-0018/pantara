import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { fmt } from "@/core/money";
import { edgesFor } from "@/modules/network/queries";

export const dynamic = "force-dynamic";

/** Relationships as a file (SPEC §The network · 9, U6). */
export async function GET() {
  const actor = await viewer();
  if (!actor?.companyId) return new NextResponse("Not found", { status: 404 });
  const edges = await edgesFor(actor.companyId, {}, actor);
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [["company", "handle", "kind", "jobs", "settled", "totals", "first", "last", "fields"].join(",")];
  for (const e of edges) lines.push([e.name, e.handle, e.kind, e.jobs, e.settled, Object.entries(e.totals).map(([c, v]) => fmt(v, c)).join(" "), e.first_at?.toISOString() ?? "", e.last_at?.toISOString() ?? "", e.fields.join(" ")].map(esc).join(","));
  return new NextResponse(lines.join("\n") + "\n", { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="pantara-network-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
