"use server";
/* ─── ROUND 23 · G3 · “I have delivered it.” ────────────────────────────────

   ⛔ **ONLY THE HOLDER, AND ONLY WHILE IT IS HELD.** *Both clauses are in the
   statement: `holder = $viewer` and `state = 'held'`.* **Delivering is a claim,
   not a close** — the state says `delivered` and the job does not move again
   until the other side ticks.

   ⛔ **AND IT WRITES THE HOLDER'S TICK IN THE SAME TRANSACTION, BECAUSE THE
   PRODUCT ALREADY SAYS IT DOES.** *`/brick`'s own copy on this control:
   "**This is your tick.** It says the work was handed over as agreed. It
   releases nothing on its own — the job closes when the issuer ticks it too."*
   **Two rows, one sentence a member says, so it is a transaction with a name of
   its own rather than two acts one press apart** — and a delivery that landed
   without its tick would be a job waiting on a tick its holder believes they
   already gave.                                                            */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { refreshJobs } from "@/lib/db/jobs";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function deliverJob(code: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const at = Date.now();
  const moved = await tx(async (q) => {
    const rows = await q<{ label: string }>(
      `update jobs set state = 'delivered', moved_at = $1
        where label = $2 and holder = $3 and state = 'held'
        returning label`,
      [at, code, who.id]);
    if (!rows.length) return rows;
    await q(
      `insert into ticks (job_id, by, member_id, at)
       select id, 'holder', $1, $2 from jobs where label = $3 and holder = $1
       on conflict (job_id, by) do nothing`,
      [who.id, at, code]);
    return rows;
  });

  if (!moved.length)
    return refused("Only the member holding it may declare it done, and only while it is held.", "not-yours");
  /* ⛔ STEP ⑤: the next read sees it. A write nobody can see is a leak. */
  refreshJobs();
  return did("Ticked — waiting on the issuer.", `ticks[${code},holder]`, { code, state: "delivered" }, `/brick/${code}`);
}
