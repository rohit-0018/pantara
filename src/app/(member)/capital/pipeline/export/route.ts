import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { csvCell as esc, csvMoney as decimal } from "@/core/csv";
import { investorPro, pipelineOf } from "@/modules/jobs/market-queries";
import { STAGE_WORDS } from "@/modules/jobs/acts/pipeline";

export const dynamic = "force-dynamic";

/** The pipeline as a file (Capital Tab: Investor Pro "export notes and history"): one row a raise, the company's own rows only. */
export async function GET() {
  const actor = await viewer();
  if (!actor?.companyId) return new NextResponse("Not found", { status: 404 });
  if (!(await investorPro(actor.companyId))) return new NextResponse("The pipeline export is part of Investor Pro. See /premium.", { status: 403, headers: { "content-type": "text/plain; charset=utf-8" } });
  const lines = [["Raise", "Code", "Company", "Amount", "Currency", "Stage", "Remind on", "Note", "Updated"].map(esc).join(",")];
  for (const r of await pipelineOf(actor.companyId)) lines.push([r.title, r.code, r.company, decimal(r.price), r.currency, STAGE_WORDS[r.stage as keyof typeof STAGE_WORDS] ?? r.stage, r.remindOn ?? "", r.note, r.updatedAt.toISOString().slice(0, 10)].map(esc).join(","));
  return new NextResponse(lines.join("\n") + "\n", { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="pantara-pipeline-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
