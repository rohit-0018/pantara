"use server";
/* ─── ROUND 23 · G3 · “I tick that it is done.” ─────────────────────────────

   > # ⛔ **THIS IS THE PRODUCT'S THESIS AND NOT A DETAIL.**
   > *`types.ts`, since round one: "BOTH PARTIES TICK. A job closes when the
   > issuer and the holder have each approved it. **Neither can approve alone
   > and neither can approve for the other.** There is no third party."*
   > **A one-sided close would be the single most damaging thing this round
   > could ship** — it is the mechanism the whole trust record rests on.

   ⛔ **WHICH SIDE YOU ARE ON IS READ FROM THE JOB, NEVER PASSED IN.** The
   statement's `case` looks at the row: if you are its issuer you tick as the
   issuer, if you hold it you tick as the holder, **and if you are neither the
   `where` returns nothing.** *A `by` parameter would be an impersonation hole
   with a friendly signature, one field over from the one rule 2 forbids.*

   ⚑ **IT IS A TRANSACTION WITH A NAME OF ITS OWN, WHICH RULE 1 ALLOWS:** the
   tick and the close are one act, because a tick that lands and a close that
   does not is a job that is finished and does not say so.
   ⛔ **AND THE CLOSE COUNTS THE ROWS RATHER THAN TRUSTING THE CALLER** —
   `unique (job_id, by)` means two ticks are two SIDES, so `count = 2` is the
   product's sentence expressed as arithmetic the database does.            */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { refreshJobs } from "@/lib/db/jobs";
import { refreshStanding } from "@/lib/db/standing";
import { uuidv7 } from "@/lib/db/uuid";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function tickJob(code: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is no tick to write.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const out = await tx(async (q) => {
    const wrote = await q<{ by: string }>(
      `insert into ticks (job_id, by, member_id, at)
       select j.id,
              case when j.issuer = $1 then 'issuer' else 'holder' end,
              $1, $2
         from jobs j
        where j.label = $3
          and (j.issuer = $1 or j.holder = $1)
          and j.state in ('delivered', 'disputed')
       on conflict (job_id, by) do nothing
       returning by`,
      [who.id, Date.now(), code]);
    /* ⛔ A TICK THAT IS ALREADY THERE IS NOT A REFUSAL, AND THE GATE FOUND IT.
       *`SC-0108` had a seeded issuer approval, so the issuer's insert hit
       `on conflict do nothing`, returned no rows, and the act refused — leaving
       a job with two ticks sitting at `delivered`.* **The guard is still the
       insert's `where`; this only asks which of the two silences it was.**
       ⚑ A member who is not a party has no tick to find, so the answer is the
       same refusal it always was. */
    let side = wrote[0]?.by;
    if (!wrote.length) {
      const already = await q<{ by: string }>(
        `select t.by from ticks t join jobs j on j.id = t.job_id
          where j.label = $1 and t.member_id = $2`, [code, who.id]);
      if (!already.length) return null;
      side = already[0].by;
    }

    /* ⛔ BOTH, OR NOTHING MOVES. */
    const at = Date.now();
    const closed = await q<{ state: string }>(
      `update jobs set state = 'verified', moved_at = $1
        where label = $2
          and (select count(*) from ticks t join jobs j2 on j2.id = t.job_id where j2.label = $2) = 2
        returning state`,
      [at, code]);

    /* ─── ⛔ ROUND 28 · L3 · AND THE HOLDER'S STANDING MOVES ─────────────────
       > # ⛔ **`grep -rn "standing" src/server/acts/` USED TO EXIT 1 WITH ZERO OUTPUT.**
       > *His own sentence is why: "as they use their account things will fall
       > into place." A real member could deliver a real brick and every figure
       > about them stayed where the fixture left it.*
       ⛔ **VERIFICATION IS WHAT COUNTS, NOT DELIVERY.** *`types.ts:19` defines
       `delivered` as "holder says done, awaiting verification" — an event on
       that is a member moving their own score by asserting they finished.*
       **This runs only on the transition that needs both ticks.**
       ⛔ **AND THE k-TH DELIVERY TO ONE COUNTERPARTY IS WORTH 1/k**, counted in
       the statement from the rows already there, so two ticks racing cannot
       both read k=1. *The `unique (handle_id, job, kind)` is the second guard:
       an act that runs twice writes one row.* */
    if (closed.length) {
      await q(
        `insert into standing_events (id, handle_id, job, kind, counterparty, weight, k, at)
         select $1::uuid, j.holder, j.label, 'completion', mi.label,
                1.0 / (1 + (select count(*) from standing_events e2
                             where e2.handle_id = j.holder and e2.counterparty = mi.label
                               and e2.kind = 'completion')),
                1 + (select count(*) from standing_events e3
                      where e3.handle_id = j.holder and e3.counterparty = mi.label
                        and e3.kind = 'completion'),
                $2::bigint
           from jobs j join members mi on mi.id = j.issuer
          where j.label = $3::text and j.holder is not null
         on conflict (handle_id, job, kind) do nothing`,
        [uuidv7(at), at, code]);
    }
    return { side, closed: closed.length > 0 };
  });

  if (!out)
    return refused(
      "Only the two parties tick, only once each, and only after it is delivered.",
      "not-yours");
  /* ⛔ STEP ⑤: the next read sees it. A write nobody can see is a leak. */
  refreshStanding();
  refreshJobs();
  return did(
    out.closed
      ? "Both sides have ticked. It is closed."
      : `Your tick is written as the ${out.side}. It closes when the other side ticks.`,
    `ticks[${code},${out.side}]`,
    { code, side: out.side, closed: out.closed },
    `/brick/${code}`);
}
