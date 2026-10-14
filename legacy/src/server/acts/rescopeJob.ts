"use server";
/* ─── ROUND 23 · G6 · “Nobody in the room took it. Open it to everybody.” ───

   ⛔ **ONLY THE ISSUER, AND ONLY WHILE IT IS STILL OPEN AND STILL SCOPED.**
   *Re-scoping widens who may see a job; it is not a thing the market does to
   you, and it is not a thing a holder does — the three clauses say so.*

   ⚑ **AND THE JOB CARRIES ITS HISTORY WITH IT**, which is the Studio's own copy
   on this control: nothing is re-minted, the same row simply becomes visible to
   everybody.                                                                */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { refreshJobs } from "@/lib/db/jobs";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function rescopeJob(code: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const moved = await sql<{ label: string }>(
    `update jobs set visibility = 'public', moved_at = $1
      where label = $2 and issuer = $3 and state = 'open'
        and coalesce(visibility, 'society') <> 'public'
      returning label`,
    [Date.now(), code, who.id]);

  if (!moved.length)
    return refused("Only the member who issued it may widen it, and only while it is open and still scoped.", "not-yours");
  refreshJobs();
  return did("Re-scoped — the whole market can see it, and it carries its history.",
    `jobs.visibility[${code}]`, { code, visibility: "public" }, `/brick/${code}`);
}
