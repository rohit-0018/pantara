"use server";
/* ─── ROUND 23 · G3 · “I take this job.” ────────────────────────────────────

   ⛔ **THE GUARD IS THE `WHERE` AND THERE IS NO `if` ABOVE IT.** *Only an OPEN
   job · that nobody holds · that you did not issue.* **Each of those is a
   clause, so a second caller cannot bypass one** — and a member who is not
   entitled does not get a refusal from the application, they get zero rows.

   ⚑ **`state = 'open'` IS NOT DECORATION.** A job already held would otherwise
   change hands silently on a double press, which is the shape of every
   race-condition bug this product could have.                              */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { refreshJobs } from "@/lib/db/jobs";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function takeJob(code: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is nobody to hold it.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const moved = await sql<{ label: string }>(
    `update jobs set holder = $1, state = 'held', moved_at = $2
      where label = $3 and state = 'open' and holder is null and issuer <> $1
      returning label`,
    [who.id, Date.now(), code]);

  if (!moved.length)
    return refused(
      "It is not open, or somebody already holds it, or it is yours — a job you issued is not a job you can take.",
      "not-yours");
  /* ⛔ STEP ⑤: the next read sees it. A write nobody can see is a leak. */
  refreshJobs();
  return did("Taken — the clock is running.", `jobs.holder[${code}]`, { code, state: "held" }, `/brick/${code}`);
}
