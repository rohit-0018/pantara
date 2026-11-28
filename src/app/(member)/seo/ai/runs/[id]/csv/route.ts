// A run's answers as CSV (GEO spec P0 "CSV export", §29 section 13): one row per ask, with what it names and cites. The company's own run
// only; a cell a spreadsheet would run as a formula is written as text (core/csv).
import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { aiRunOf } from "@/modules/seo/ai-queries";
import { aiRunCsv } from "@/modules/seo/ai-csv";

export const dynamic = "force-dynamic";

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const who = await viewer();
  const v = who?.companyId && /^[0-9a-f-]{36}$/.test(id) ? await aiRunOf(id, who.companyId) : null;
  if (!v) return new NextResponse("Not found", { status: 404 });
  const day = new Date(v.run.created_at).toISOString().slice(0, 10);
  return new NextResponse(aiRunCsv(v), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="ai-answers-${day}.csv"`, "cache-control": "private, no-store" } });
}
