"use server";
/* ─── ROUND 23 · G3 · “It is not what I asked for.” ─────────────────────────

   ⛔ **ONLY THE ISSUER, AND ONLY AGAINST A DELIVERY.** *Disputing is the
   issuer's answer to a claim of delivery, so there must be one:
   `state = 'delivered'` is a clause, not a courtesy.*
   ⚑ **AND IT DOES NOT DELETE THE HOLDER'S TICK.** A dispute is a second
   sentence beside the first, not a rewrite of it — `ticks` keeps what was
   said and `verified` still needs both.                                    */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { refreshJobs } from "@/lib/db/jobs";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function disputeJob(code: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const moved = await sql<{ label: string }>(
    `update jobs set state = 'disputed', moved_at = $1
      where label = $2 and issuer = $3 and state = 'delivered'
      returning label`,
    [Date.now(), code, who.id]);

  if (!moved.length)
    return refused("Only the member who issued it may dispute a delivery, and only once there is one.", "not-yours");
  /* ⛔ STEP ⑤: the next read sees it. A write nobody can see is a leak. */
  refreshJobs();
  return did("Disputed — it is on the record as unfinished.", `jobs.state[${code}]`, { code, state: "disputed" }, `/brick/${code}`);
}
