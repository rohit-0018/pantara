/* ─── ROUND 27 · K2 · WHAT A MEMBER ALREADY SAID ABOUT HOW A JOB ENDS ───────

   ⛔ **ONE READ, AND IT IS NOT AN OVERLAY.** *`resolutions` has no counterpart
   in the generated record — nothing in `seed.ts` has ever held one — so there
   is nothing to overlay ONTO.* **A row that exists only in the table is read
   from the table**, which is the shape `lib/db/cuts.ts` settled for the same
   reason in round 24.

   ⚑ **IT ANSWERS FOR ONE MEMBER ON ONE JOB**, because that is what the panel
   draws: your own sentence, so it is shown back to you rather than asked for
   again. *The OTHER side's sentence is deliberately not returned — `agreed()`
   inside the act is the only thing that compares them, and a surface that could
   read the other party's position before saying its own would turn a
   resolution into a negotiation with one side holding the cards.*           */
import { sql } from "./pg";
import { noteRead } from "./reached";

export interface Ending { outcome: string; back: number; why: string }

export async function endingSaidBy(job: string, handle: string): Promise<Ending | null> {
  try {
    /* ⛔ THE SIDE IS DERIVED FROM THE JOB, NOT PASSED. *Same rule as the act's:
       which side you are on is a fact about the row, and a caller that could
       name it could read the other one.* */
    const rows = await sql<{ outcome: string; back_gbp: string; why: string }>(
      `select r.outcome, r.back_gbp::text as back_gbp, r.why
         from resolutions r
         join jobs j on j.label = r.job
         join members m on m.label = $2::text
        where r.job = $1::text
          and r.said_by = case when j.issuer = m.id then 'issuer-side' else 'holder-side' end
          and (m.id in (j.issuer, j.holder))`, [job, handle]);
    noteRead("a resolution", true);
    const r = rows[0];
    return r ? { outcome: r.outcome, back: Number(r.back_gbp), why: r.why } : null;
  } catch (e) {
    noteRead("a resolution", false, e);
    return null;
  }
}
