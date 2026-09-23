"use server";
/* ─── ROUND 23 · G4 · “I say this to you.” ──────────────────────────────────

   ⛔ **THE GUARD IS A MEMBERSHIP ROW AND IT IS IN THE STATEMENT.** *`insert …
   select … where exists (a row saying you are in this room)` — so a member who
   is not in the room does not get a refusal from the application, they get zero
   rows.* **That is the same sentence `G3`'s five acts make, one table over.**

   ⚑ **IT WAS `writeToRoom` AND THE GATE REFUSED THE NAME** — rule 5, and it is
   right: *write* is what the database does, not what a member says. **`sayOnWire`
   is its sibling one surface over.**

   ⚑ **AND IT IS WHY `room_members` IS A TABLE RATHER THAN A DERIVATION AT READ
   TIME.** A guard has to be a row; a derivation is something a caller can be
   given the wrong answer about.                                            */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function sayToRoom(room: string, body: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is nobody to say it.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;
  const said = String(body ?? "").trim();
  if (!said) return refused("There is nothing in the box to send.", "refused");

  const at = Date.now();
  const id = uuidv7(at);
  /* ⛔ EVERY PARAMETER IN A `SELECT` LIST IS CAST, AND THIS COST A 500.
     *Postgres infers a parameter's type from where it is used; in an
     `insert … select $1, $2, …` there is nothing to infer from, so it answers
     "could not determine data type of parameter $1" and the act returned the
     generic refusal.* **The insert-select is worth the casts: it is what puts
     the membership check INSIDE the statement rather than above it.** */
  let wrote: { label: string }[] = [];
  try {
    wrote = await sql<{ label: string }>(
      `insert into messages (id, label, room_id, author, body, at)
       select $1::uuid, $2::text, r.id, $3::uuid, $4::text, $5::bigint
         from rooms r
        where r.label = $6::text
          and exists (select 1 from room_members rm
                       where rm.room_id = r.id and rm.member_id = $3::uuid)
       returning label`,
      /* ⚑ THE ORDER IS THE STATEMENT'S, NOT THE SENTENCE'S — $3 is the author
         and $6 is the room, and the first version passed them the way a person
         would say them. Postgres said so exactly: *invalid input syntax for
         type uuid: "th-0"*. */
      [id, `m-live-${id.slice(0, 8)}${id.slice(-4)}`, who.id, said.slice(0, 2000), at, room]);
  } catch (e) {
    console.error("[pantara] sayToRoom refused:", e);
    return refused("The record refused it — nothing was sent.", "refused");
  }

  if (!wrote.length)
    return refused("That room is not one you are in — a message is only written where somebody put you.", "not-yours");
  return did("Said — it is in the room.", `messages[${wrote[0].label}]`, { id: wrote[0].label, at }, "/inbox");
}
