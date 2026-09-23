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
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { refreshJobs } from "@/lib/db/jobs";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function returnJob(code: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const moved = await sql<{ label: string }>(
    `update jobs set holder = null, state = 'open', moved_at = $1
      where label = $2 and holder = $3 and state = 'held'
      returning label`,
    [Date.now(), code, who.id]);

  if (!moved.length)
    return refused("Only the member holding it may hand it back, and only before they have declared it done.", "not-yours");
  /* ⛔ STEP ⑤: the next read sees it. A write nobody can see is a leak. */
  refreshJobs();
  return did("Handed back — it is on the market again.", `jobs.holder[${code}]`, { code, state: "open" }, `/brick/${code}`);
}
