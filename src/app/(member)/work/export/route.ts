import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { workList } from "@/modules/jobs/queries";
import { bandOf, isBand } from "@/modules/jobs/work-queries";
import { clean, fieldCode, dayEdge } from "@/core/params";
import { csvCell as esc, csvMoney } from "@/core/csv";

export const dynamic = "force-dynamic";
const EXPORT_CHUNK = 1000, EXPORT_CAP = 200_000; // a runaway guard far past any real company's history

/** The work list as a file the member can keep (SPEC §The work list · 8, U4). */
export async function GET(req: Request) {
  const actor = await viewer();
  if (!actor?.companyId) return new NextResponse("Not found", { status: 404 });
  const u = new URL(req.url);
  const g = (k: string) => clean(u.searchParams.get(k));
  const filters = { state: g("state"), field: fieldCode(g("field")), counterparty: g("with"), from: dayEdge(g("from"), actor.settings.timezone, "start"), to: dayEdge(g("to"), actor.settings.timezone, "end") };
  // the side and band the page shows: the file holds the rows on screen, not both sides (walkthrough 2026-10-24 W3)
  const side = g("side") === "held" || g("side") === "issued" ? g("side") : null;
  const band = isBand(g("band")) ? g("band") : null;
  const now = Date.now();
  const companyId = actor.companyId;
  const enc = new TextEncoder();
  // every row, not the first page: streamed a page at a time so a long history is neither cut off nor held in memory (P2-15)
  const body = new ReadableStream<Uint8Array>({
    async start(ctl) {
      try {
        ctl.enqueue(enc.encode(["code", "title", "state", "side", "counterparty", "price", "currency", "deadline", "posted", "accepted", "delivered", "overdue"].join(",") + "\n"));
        for (let offset = 0; offset < EXPORT_CAP; offset += EXPORT_CHUNK) {
          const list = await workList(companyId, filters, { limit: EXPORT_CHUNK, offset, offered: false });
          const rows = list.rows.filter((r) => (!side || (side === "held") === r.mine) && (!band || bandOf(r, now) === band));
          ctl.enqueue(enc.encode(rows.map((r) => [r.code, r.title, r.state, r.mine ? "holder" : "poster", r.mine ? r.poster_name : r.holder_name ?? "", csvMoney(r.price), r.currency, /* a plain number beside its currency, as /network writes it (24 T-9) */ r.deadline?.toISOString() ?? "", r.posted_at?.toISOString() ?? "", r.accepted_at?.toISOString() ?? "", r.delivered_at?.toISOString() ?? "", r.overdue ? "yes" : "no"].map(esc).join(",") + "\n").join("")));
          if (!list.more) break;
        }
        ctl.close();
      } catch (e) { ctl.error(e); }
    },
  });
  return new NextResponse(body, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="pantara-work-${side === "issued" ? "posted-" : side === "held" ? "held-" : ""}${new Date().toISOString().slice(0, 10)}.csv"` } });
}
