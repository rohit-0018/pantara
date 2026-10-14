import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { toMinor } from "@/core/money";
import { stats } from "@/modules/prices/queries";

export const dynamic = "force-dynamic";

/** The data behind the page as a file (SPEC §Prices · 8). */
export async function GET(req: Request) {
  const actor = await viewer();
  if (!actor) return new NextResponse("Not found", { status: 404 });
  const u = new URL(req.url); const g = (k: string) => u.searchParams.get(k) ?? undefined;
  const rows = await stats({ field: g("field"), days: g("days") ? Number(g("days")) : undefined, sizeMin: g("min") ? toMinor(g("min")!) ?? undefined : undefined, sizeMax: g("max") ? toMinor(g("max")!) ?? undefined : undefined, currency: g("currency") });
  const lines = [["field", "currency", "n", "p25_minor", "p50_minor", "p75_minor", "median_hours_to_accept", "thin", "sample"].join(",")];
  for (const r of rows) lines.push([r.fieldId, r.currency, r.n, r.p25 ?? "", r.p50 ?? "", r.p75 ?? "", r.hoursToAccept ?? "", r.thin ? "yes" : "no", r.sample.join(" ")].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
  return new NextResponse(lines.join("\n") + "\n", { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="pantara-prices-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
