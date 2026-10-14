import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { fmt } from "@/core/money";
import { workList } from "@/modules/jobs/queries";

export const dynamic = "force-dynamic";

/** The work list as a file the member can keep (SPEC §The work list · 8, U4). */
export async function GET(req: Request) {
  const actor = await viewer();
  if (!actor?.companyId) return new NextResponse("Not found", { status: 404 });
  const u = new URL(req.url);
  const list = await workList(actor.companyId, { state: u.searchParams.get("state") ?? undefined, field: u.searchParams.get("field") ?? undefined, counterparty: u.searchParams.get("with") ?? undefined, from: u.searchParams.get("from") ? new Date(u.searchParams.get("from")!) : undefined, to: u.searchParams.get("to") ? new Date(u.searchParams.get("to")!) : undefined });
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [["code", "title", "state", "side", "counterparty", "price", "currency", "deadline", "posted", "accepted", "delivered", "overdue"].join(",")];
  for (const r of list.rows) lines.push([r.code, r.title, r.state, r.mine ? "holder" : "poster", r.mine ? r.poster_name : r.holder_name ?? "", fmt(r.price, r.currency), r.currency, r.deadline?.toISOString() ?? "", r.posted_at?.toISOString() ?? "", r.accepted_at?.toISOString() ?? "", r.delivered_at?.toISOString() ?? "", r.overdue ? "yes" : "no"].map(esc).join(","));
  return new NextResponse(lines.join("\n") + "\n", { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="pantara-work-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
