import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { fmt } from "@/core/money";
import { workList } from "@/modules/jobs/queries";
import { clean, fieldCode, dayEdge } from "@/core/params";

export const dynamic = "force-dynamic";

/** The work list as a file the member can keep (SPEC §The work list · 8, U4). */
export async function GET(req: Request) {
  const actor = await viewer();
  if (!actor?.companyId) return new NextResponse("Not found", { status: 404 });
  const u = new URL(req.url);
  const g = (k: string) => clean(u.searchParams.get(k));
  const list = await workList(actor.companyId, { state: g("state"), field: fieldCode(g("field")), counterparty: g("with"), from: dayEdge(g("from"), actor.settings.timezone, "start"), to: dayEdge(g("to"), actor.settings.timezone, "end") });
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [["code", "title", "state", "side", "counterparty", "price", "currency", "deadline", "posted", "accepted", "delivered", "overdue"].join(",")];
  for (const r of list.rows) lines.push([r.code, r.title, r.state, r.mine ? "holder" : "poster", r.mine ? r.poster_name : r.holder_name ?? "", fmt(r.price, r.currency), r.currency, r.deadline?.toISOString() ?? "", r.posted_at?.toISOString() ?? "", r.accepted_at?.toISOString() ?? "", r.delivered_at?.toISOString() ?? "", r.overdue ? "yes" : "no"].map(esc).join(","));
  return new NextResponse(lines.join("\n") + "\n", { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="pantara-work-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
