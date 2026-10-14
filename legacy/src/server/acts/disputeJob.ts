"use server";
/* ─── ROUND 23 · G3 · “It is not what I asked for.” ─────────────────────────

   ⛔ **ONLY THE ISSUER, AND ONLY AGAINST A DELIVERY.** *Disputing is the
   issuer's answer to a claim of delivery, so there must be one:
   `state = 'delivered'` is a clause, not a courtesy.*
   ⚑ **AND IT DOES NOT DELETE THE HOLDER'S TICK.** A dispute is a second
   sentence beside the first, not a rewrite of it — `ticks` keeps what was
   said and `verified` still needs both.                                    */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { refreshJobs } from "@/lib/db/jobs";
import { refreshStanding } from "@/lib/db/standing";
import { uuidv7 } from "@/lib/db/uuid";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function disputeJob(code: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  /* ⛔ ROUND 28 · L3 · TWO STATEMENTS NOW, SO IT IS A TRANSACTION WITH A NAME
     OF ITS OWN. *The dispute and the mark against the HOLDER are one act — and
     note whose standing moves: the issuer raises it, the holder carries it.* */
  const at = Date.now();
  const moved = await tx(async (q) => {
    const rows = await q<{ label: string; holder: string | null }>(
      `update jobs set state = 'disputed', moved_at = $1
        where label = $2 and issuer = $3 and state = 'delivered'
        returning label, holder::text as holder`,
      [at, code, who.id]);
    if (!rows.length || !rows[0].holder) return rows;
      /* ─── ⛔ ROUND 28 · L3 · AND IT IS A FAILURE ON THE RECORD ───────────
         **THE RECORD'S OWN RULE, AND IT IS THE ONE TO MATCH:** *`seed.ts:1406`
         — `const isFailure = b.state === "disputed" || b.state === "returned";`*
         **So a hand-back and a dispute are failures, and verification is the
         only completion.** ⚑ *No act is allowed to differ from the fixture's
         rule without the divergence being argued, and none does.*
         ⛔ **A FAILURE'S WEIGHT IS 1, NOT 1/k.** *The 1/k discount exists so
         eleven deliveries to one counterparty are not eleven independent
         pieces of evidence that you deliver. A failure is not evidence that
         accumulates — it is a thing that happened — and discounting the second
         one would mean failing the same buyer twice costs less than failing two
         buyers once.*
         ⚑ **AND `k` IS STILL RECORDED**, because the ledger replays these rows
         and a `k` of zero would read as a missing field rather than a rule. */
      await q(
        `insert into standing_events (id, handle_id, job, kind, counterparty, weight, k, at)
         select $1::uuid, $2::uuid, j.label, 'failure', mi.label, 1.0,
                1 + (select count(*) from standing_events e2
                      where e2.handle_id = $2::uuid and e2.counterparty = mi.label
                        and e2.kind = 'failure'),
                $3::bigint
           from jobs j join members mi on mi.id = j.issuer
          where j.label = $4::text
         on conflict (handle_id, job, kind) do nothing`,
        [uuidv7(at), rows[0].holder, at, code]);
    return rows;
  });

  if (!moved.length)
    return refused("Only the member who issued it may dispute a delivery, and only once there is one.", "not-yours");
  /* ⛔ STEP ⑤: the next read sees it. A write nobody can see is a leak. */
  refreshJobs();
  refreshStanding();
  return did("Disputed — it is on the record as unfinished.", `jobs.state[${code}]`, { code, state: "disputed" }, `/brick/${code}`);
}
