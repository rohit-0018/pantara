"use server";
/* ─── ROUND 24 · H3 · “Here is what I want.” ────────────────────────────────

   ⛔ **THE CONVERSATION BECOMES A ROW THE MOMENT IT STARTS**, because what was
   agreed is the thing both parties later argue about — and a conversation that
   only exists in a browser tab cannot be argued about at all.

   ⚑ **THE CUTTER RUNS BEFORE THE STATEMENT, NOT INSIDE IT.** *Rule 1 is one act,
   one statement; `cutFor` is a library that reads, and a read before a write is
   not a second write.* **A refusal never becomes a row** — there is nothing to
   converse about.                                                            */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";
import { cutFor } from "@/lib/cut/cutter";
import { hydrateTemplates } from "@/lib/db/templates";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function startCut(objective: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is nobody to cut this for.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const text = objective.trim();
  if (text.length < 8) return refused("Say what you need in a sentence and I will cut it.", "refused");

  await hydrateTemplates();
  const cut = await cutFor(text);
  if (!cut.ok) return refused(`${cut.says} ${cut.wouldPass}`, "refused");

  const at = Date.now();
  const id = uuidv7(at);
  const rows = await sql<{ id: string }>(
    `insert into cuts (id, member_id, objective, path, confidence, source, rows, created_at, moved_at)
     values ($1::uuid, $2::uuid, $3::text, $4::text, $5::double precision, $6::text, $7::jsonb, $8::bigint, $8::bigint)
     returning id`,
    [id, who.id, text, cut.path, cut.confidence, cut.from, JSON.stringify(cut.rows), at]);

  if (!rows.length) return refused("The record refused it — nothing was cut.", "refused");
  return did(`Cut into ${cut.rows.length} ${cut.rows.length === 1 ? "job" : "jobs"}, from a ${cut.path}.`,
    `cuts[${id}]`, { id, path: cut.path }, `/make?cut=${id}`);
}
