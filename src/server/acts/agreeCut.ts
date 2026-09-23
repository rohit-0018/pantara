"use server";
/* ─── ROUND 24 · H3 · “Yes. Build that.” ────────────────────────────────────

   **His words:** *"you come to a consensus you are happy paying x money for x
   bricks."* ⛔ **THE AGREEMENT IS AN ACT, NOT A BUTTON** — it is the moment the
   draft stops being a conversation and becomes jobs other people can take.

   ── THE COMPOSITION IT OBEYS · `notes/cut-sources.md` H3 ② ──────────────────

   > Contra's review step, image opened: **"Both you and Mike are responsible
   > for confirming the terms below are correct."** *Not "confirm" — it names
   > who is bound.* **So this act's own sentence names the issuer**, because
   > from this instant the jobs are theirs to answer for.

   ⛔ **NO MONEY MOVES.** `R26` owns escrow. A posted job STATES its
   consideration and holds nothing, which is exactly what `postBrick` already
   does and what the Workshop already says on the surface.

   ⛔ **AND IT DOES NOT CALL `postBrick`.** *Rule 1: no act calls another act.*
   **It is one transaction with a name of its own** — every job, and the stamp
   that closes the conversation, or nothing.                                  */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";
import { refreshJobs } from "@/lib/db/jobs";
import { did, refused, type Did, mustBeVerified } from "./_shape";
import type { DraftBrick } from "@/lib/types";

export async function agreeCut(cutId: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is nobody to issue these jobs.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  return tx(async (q) => {
    /* ⛔ THE GUARD IS THE `WHERE`: yours, and not already agreed. A second press
       finds no row and changes nothing, which is the shape of every
       double-submit bug this product could have. */
    const found = await q<{ objective: string; rows: unknown }>(
      `select objective, rows from cuts
        where id = $1::uuid and member_id = $2::uuid and agreed_at is null`,
      [cutId, who.id]);
    if (!found.length) return refused("That is not a draft of yours, or you have already agreed it.", "not-yours");

    const rows = (typeof found[0].rows === "string" ? JSON.parse(found[0].rows) : found[0].rows) as DraftBrick[];
    if (!rows.length) return refused("There are no jobs left in that cut to agree to.", "refused");

    const at = Date.now();
    const made: string[] = [];
    for (const r of rows) {
      /* ⛔ A GAP ROW IS NOT POSTED. *The Analyst wrote it because no registry
         type fits; posting it would put a job on the Market that nobody can
         price and nobody can match.* **It stays in the conversation.** */
      if (r.gap) continue;
      const wrote = await q<{ label: string }>(
        `insert into jobs (id, label, issuer, state, domain, type_code, title, brief,
                           price, timing, upfront, deadline, posted_at, moved_at, transferable)
         select $1::uuid,
                $2::text || '-' || lpad((coalesce(max(substring(j.label from '[0-9]+$')::int), 94) + 7)::text, 4, '0'),
                $3::uuid, 'open', $2::text, $4::text, $5::text, $6::text,
                $7::bigint, $8::text, $9::double precision, $10::bigint, $11::bigint, $11::bigint, false
           from jobs j
          where j.label like $2::text || '-%'
         returning label`,
        [uuidv7(at + made.length), r.domain, who.id, r.typeCode, r.title,
         `Agreed from a cut of "${found[0].objective}".`,
         Math.max(0, Math.round(r.openingPrice || 0)), r.timing ?? "on-confirmation",
         Number(r.upfront ?? 0), at + 21 * 86_400_000, at]);
      if (!wrote.length) return refused("The record refused one of the jobs — nothing was posted.", "refused");
      made.push(wrote[0].label);
    }

    await q(`update cuts set agreed_at = $1::bigint, moved_at = $1::bigint where id = $2::uuid`, [at, cutId]);
    refreshJobs();
    return did(
      `Agreed — ${made.length} ${made.length === 1 ? "job is" : "jobs are"} on the Market, issued by @${who.handle}, and they are yours to answer for.`,
      `jobs[${made.join(" ")}]`, { jobs: made }, `/market?q=${encodeURIComponent(made[0] ?? "")}`);
  });
}
