/* ─── ROUND 27 · K2 · THE ROWS A JOB'S MONEY MOVED IN ───────────────────────

   ⛔ **IT EXISTS SO THE ROW'S REQUIREMENT CAN BE ASKED OF THE PRODUCT RATHER
   THAN OF THE DATABASE.** *"A partial resolution writes two rows, not one
   adjusted figure" is a claim about the record, and a gate that opened `psql`
   to check it would be asserting about a table instead of about the thing that
   reads the table.* ⚑ **`ROUND-19` §③'s rule from the other side: the
   instrument must ask the product.**

   ⛔ **ROUND 30 · M5 · AND THE PARAGRAPH THAT USED TO BE HERE WAS THE FAULT.**
   *It said: "AND IT IS NOT PUBLIC. A settlement names two members and a sum;
   the middleware turns a request with no session round." **Every word true, and
   not the claim that mattered.*** *The middleware checks that a cookie EXISTS,
   deliberately — it runs on the edge and the spine reads `node:fs` — so*
   ⛔ **`curl -H 'cookie: pantara.session=made-up-value-nobody-issued'` ANSWERED
   200** *with the settlement rows for any job named: kind, cause, who decided,
   the amount in GBP, and BOTH PARTIES' STATED RESOLUTIONS.*
   ⚑ **Round fifteen's sharpest finding, exactly: a stale CLAIM is found by
   driving, a stale REFUSAL is found by nothing, because everything about it
   reads as rigour.** *When a surface refuses, check the refusal is still true.*

   **IT ANSWERS A PARTY TO THAT JOB AND NOBODY ELSE.** *`lib/db/parties.ts` is
   the lens, because a job's two parties live in two places — the `jobs` row
   once somebody has moved it, and the generated record for everything nobody
   has touched.*                                                          */
import { NextResponse } from "next/server";
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { partiesOf, isParty } from "@/lib/db/parties";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const job = new URL(req.url).searchParams.get("job") ?? "";
  if (!job) return NextResponse.json({ error: "name a job" }, { status: 400 });

  /* ⛔ THE HALF THE MIDDLEWARE CANNOT RUN. *A cookie with no row is not a
     session* (`session.ts` §J5), *and this is the only place that can say so.* */
  const who = await viewer();
  if (!who) return NextResponse.json({ error: "You are not signed in." }, { status: 401 });

  const parties = await partiesOf(job);
  /* ⚑ THE SAME ANSWER FOR "NOT A PARTY" AND "NO SUCH JOB". *A different one
     tells a stranger which job codes are real, which is a smaller leak of the
     same kind.* */
  if (!parties.known || !isParty(parties, who.handle))
    return NextResponse.json(
      { error: "That job is not yours. A settlement is between the two parties to the work, and this endpoint answers them." },
      { status: 403 });
  const rows = await sql<{ kind: string; cause: string; decided_by: string; gbp: string }>(
    `select kind, cause, decided_by, gbp::text as gbp from settlements where job = $1::text order by at asc`,
    [job]).catch(() => []);
  /* ⛔ AND WHAT EACH SIDE SAID, because "two people agreed" is the claim the
     rows are evidence FOR, and a gate that can see only the rows cannot tell
     "they disagreed" from "the agreement did not write". */
  /* ⛔ ROUND 33 · R-BOTH-SIDES · YOUR OWN SIDE UNTIL YOU HAVE SAID IT.
     > # ⛔ **THE SURFACE ALREADY OBEYED THE RULING AND THIS ENDPOINT DID NOT.**
     > *`lib/db/endings.ts` restricts its read to `said_by = case when j.issuer =
     > m.id then 'issuer-side' else 'holder-side' end` — your own side and no
     > other — because "a surface that could read the other party's position
     > before saying its own would turn a resolution into a negotiation with one
     > side holding the cards."* **This route selected every row for the job and
     > handed them to either party: two doors onto one table, one ruled and one
     > not.**
     ⚑ **AND ONCE YOU HAVE SPOKEN, YOU SEE BOTH — because the risk the ruling
     names is gone.** *You cannot tailor an answer you have already given, and a
     member who has said their piece is entitled to know whether it was met.*
     ⛔ **THIS IS WHAT KEEPS `npm run refund` PROVABLE.** *Its own note: "a gate
     that can see only the rows cannot tell 'they disagreed' from 'the agreement
     did not write'." It reads as a party who HAS spoken, so it still gets both
     halves — breaking that would trade one silent failure for another.* */
  const mine = parties.issuer === who.handle ? "issuer-side" : "holder-side";
  const said = await sql<{ said_by: string; outcome: string; back_gbp: string }>(
    `select said_by, outcome, back_gbp::text as back_gbp
       from resolutions
      where job = $1::text
        and (said_by = $2::text
             or exists (select 1 from resolutions own
                         where own.job = $1::text and own.said_by = $2::text))`,
    [job, mine]).catch(() => []);
  return NextResponse.json({
    job,
    rows: rows.map((r) => ({ ...r, gbp: Number(r.gbp) })),
    said: said.map((r) => ({ ...r, back: Number(r.back_gbp) })),
  });
}
