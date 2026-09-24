"use server";
/* ─── ROUND 23 · G3 · “I hand it back.” ─────────────────────────────────────

   ⛔ **ONLY THE HOLDER, AND ONLY BEFORE THEY HAVE CLAIMED A DELIVERY.** *A job
   handed back is a job the market can take again — so it returns to `open` and
   loses its holder in the same statement.*
   ⚑ **`returned` IS ONE OF THE EIGHT STATES AND IT IS NOT WHERE THE JOB
   RESTS** — the record's own word for this is that it goes back to the market,
   so the row that matters is `state = 'open'` with `holder` null. *The
   `returned` state stays what the generator uses for a job somebody gave up
   on and nobody took again; `G5` owns the market's own reading of it.*    */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { refreshJobs } from "@/lib/db/jobs";
import { refreshStanding } from "@/lib/db/standing";
import { uuidv7 } from "@/lib/db/uuid";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function returnJob(code: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  /* ⛔ ROUND 28 · L3 · TWO STATEMENTS NOW, SO IT IS A TRANSACTION WITH A NAME
     OF ITS OWN. *The hand-back and the failure it writes are one act: a job
     that returns to the market with no mark against the member who dropped it
     is the market forgetting what just happened.* */
  const at = Date.now();
  const moved = await tx(async (q) => {
    const rows = await q<{ label: string }>(
      `update jobs set holder = null, state = 'open', moved_at = $1
        where label = $2 and holder = $3 and state = 'held'
        returning label`,
      [at, code, who.id]);
    if (!rows.length) return rows;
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
        [uuidv7(at), who.id, at, code]);
    return rows;
  });

  if (!moved.length)
    return refused("Only the member holding it may hand it back, and only before they have declared it done.", "not-yours");
  /* ⛔ STEP ⑤: the next read sees it. A write nobody can see is a leak. */
  refreshJobs();
  refreshStanding();
  return did("Handed back — it is on the market again.", `jobs.holder[${code}]`, { code, state: "open" }, `/brick/${code}`);
}
