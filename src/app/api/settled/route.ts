/* ─── ROUND 27 · K2 · THE ROWS A JOB'S MONEY MOVED IN ───────────────────────

   ⛔ **IT EXISTS SO THE ROW'S REQUIREMENT CAN BE ASKED OF THE PRODUCT RATHER
   THAN OF THE DATABASE.** *"A partial resolution writes two rows, not one
   adjusted figure" is a claim about the record, and a gate that opened `psql`
   to check it would be asserting about a table instead of about the thing that
   reads the table.* ⚑ **`ROUND-19` §③'s rule from the other side: the
   instrument must ask the product.**

   ⛔ **AND IT IS NOT PUBLIC.** *A settlement names two members and a sum; the
   middleware turns a request with no session round, and the rows are the ones
   `/brick/[code]` already draws to whoever can open that page.*         */
import { NextResponse } from "next/server";
import { sql } from "@/lib/db/pg";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const job = new URL(req.url).searchParams.get("job") ?? "";
  if (!job) return NextResponse.json({ error: "name a job" }, { status: 400 });
  const rows = await sql<{ kind: string; cause: string; decided_by: string; gbp: string }>(
    `select kind, cause, decided_by, gbp::text as gbp from settlements where job = $1::text order by at asc`,
    [job]).catch(() => []);
  /* ⛔ AND WHAT EACH SIDE SAID, because "two people agreed" is the claim the
     rows are evidence FOR, and a gate that can see only the rows cannot tell
     "they disagreed" from "the agreement did not write". */
  const said = await sql<{ said_by: string; outcome: string; back_gbp: string }>(
    `select said_by, outcome, back_gbp::text as back_gbp from resolutions where job = $1::text`,
    [job]).catch(() => []);
  return NextResponse.json({
    job,
    rows: rows.map((r) => ({ ...r, gbp: Number(r.gbp) })),
    said: said.map((r) => ({ ...r, back: Number(r.back_gbp) })),
  });
}
