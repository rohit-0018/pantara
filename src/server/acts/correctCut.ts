"use server";
/* ─── ROUND 24 · H3 · “Drop that one.” ──────────────────────────────────────

   ⛔ **THE CUT CHANGES, AND THE TURN IS KEPT EVEN WHEN IT DOES NOT.** *A
   correction the grammar could not read is the most valuable turn in the
   conversation — it is the sentence that would have become a template — so it
   is written as a turn and the rows are left exactly as they were.*

   ⚑ **TWO STATEMENTS IN A TRANSACTION WITH A NAME OF ITS OWN**, which rule 1
   allows and `sayOnWire` already does: the rows and the turn move together or
   neither moves.
   ⛔ **AND THE GUARD IS THE `WHERE`** — `member_id = $2` and `agreed_at is
   null`. *A cut you did not start is not yours to correct, and a cut you have
   already agreed is not a draft any more.*                                   */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";
import { correct } from "@/lib/cut/correct";
import { price } from "@/lib/making";
import { did, refused, type Did, mustBeVerified } from "./_shape";
import type { DraftBrick } from "@/lib/types";

export async function correctCut(cutId: string, text: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is no conversation to correct.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;
  const said = text.trim();
  if (!said) return refused("Say what should change.", "refused");

  return tx(async (q) => {
    const found = await q<{ rows: unknown }>(
      `select rows from cuts where id = $1::uuid and member_id = $2::uuid and agreed_at is null`,
      [cutId, who.id]);
    if (!found.length) return refused("That is not a draft of yours, or you have already agreed it.", "not-yours");

    const before = (typeof found[0].rows === "string" ? JSON.parse(found[0].rows) : found[0].rows) as DraftBrick[];
    const out = correct(said, before);
    const at = Date.now();

    await q(
      `insert into cut_turns (id, cut_id, by, body, changed, at)
       values ($1::uuid, $2::uuid, 'member', $3::text, $4::text, $5::bigint)`,
      [uuidv7(at), cutId, said, out.ok ? out.says : null, at]);

    if (!out.ok) return refused(`${out.says} ${out.wouldPass ?? ""}`.trim(), "refused");

    await q(
      `update cuts set rows = $1::jsonb, moved_at = $2::bigint
        where id = $3::uuid and member_id = $4::uuid and agreed_at is null`,
      /* ⛔ ROUND 30 · M6 · AND A CORRECTION IS PRICED TOO. *`startCut` storing
         priced rows would be undone by the first correction if this did not —
         `correct()` returns rows the same shape the cutter does.* */
      [JSON.stringify(price(out.rows)), at, cutId, who.id]);

    return did(out.says, `cuts.rows[${cutId}]`, { jobs: out.rows.length }, `/make?cut=${cutId}`);
  });
}
