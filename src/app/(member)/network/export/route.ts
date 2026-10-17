import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { fmtDate } from "@/core/when";
import { CURRENCIES } from "@/core/money";
import { edgesFor } from "@/modules/network/queries";

export const dynamic = "force-dynamic";

/** Minor units as a plain decimal a spreadsheet adds up: 720000 → "7200.00". */
const decimal = (minor: bigint) => `${minor < 0n ? "-" : ""}${(minor < 0n ? -minor : minor) / 100n}.${((minor < 0n ? -minor : minor) % 100n).toString().padStart(2, "0")}`;

/** Relationships as a file (SPEC §The network · 9, U6): a day for each date in the member's own zone, and one column per currency,
 *  so amounts in different currencies never share a cell (walkthrough 22 F, C-4). */
export async function GET() {
  const actor = await viewer();
  if (!actor?.companyId) return new NextResponse("Not found", { status: 404 });
  const edges = await edgesFor(actor.companyId, {}, actor);
  const day = (d: Date | null) => (d ? fmtDate(d, { timezone: actor.settings.timezone, dateFormat: "yyyy-MM-dd" }) : "");
  const currencies = CURRENCIES.filter((c) => edges.some((e) => e.totals[c] !== undefined));
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [["company", "handle", "line", "jobs", "ticked by both", ...currencies.map((c) => `total ${c}`), "first job", "last job", "fields"].map(esc).join(",")];
  for (const e of edges) lines.push([e.name, e.handle, e.kind === "solid" ? "job" : "vouch", e.jobs, e.settled, ...currencies.map((c) => (e.totals[c] !== undefined ? decimal(e.totals[c]!) : "")), day(e.first_at), day(e.last_at), e.fields.join(" ")].map(esc).join(","));
  return new NextResponse(lines.join("\n") + "\n", { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="pantara-network-${day(new Date())}.csv"` } });
}
