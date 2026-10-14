"use server";
/* ─── ROUND 33 · R-TALK · “I want to say something to you.” ─────────────────

   > # ⛔ **THE PRODUCT HAS A WRITE PATH, A READ PATH, A GUARD AND A GATE FOR MESSAGING — AND NO WAY TO CREATE THE ROW ALL FOUR ASK ABOUT.**
   > *Driven: `grep -rn "insert into room_members" src/` returns **nothing**.
   > `roomsFor()` joins through that table, `sayToRoom` guards on it, and
   > `npm run room` asserts against it — and the only rows in it were seeded
   > once, from `THREADS`, whose members are **invented and cannot sign in**.*
   > ⛑ **`FOUND-NOT-FIXED.md` §"NO MEMBER WHO CAN SIGN IN IS IN ANY ROOM" has
   > carried this since round 25.**

   ⛔ **AND `openARoom` IS NOT THE MISSING ACT, WHICH IS WHY READING ITS NAME IS
   NOT ENOUGH.** *It writes a `societies` row and a `society_members` row — a
   room in the SOCIETY sense, with a bar and an application and an admin trail.*
   **`rooms` / `room_members` / `messages` are a different object: the place two
   people talk.** *Two words, two tables, and the gap between them is this row.*

   ⛔ **ONE TRANSACTION WITH A NAME OF ITS OWN**, *which rule 1 allows and
   `correctCut` and `agreeCut` already do: the room, both members and the first
   message move together or none of them do.* **A room with one member in it is
   the state this act exists to end.**

   ⚑ **AND THE FIRST MESSAGE IS PART OF IT, NOT A SECOND PRESS.** *An empty room
   is a promise; `SCREENS.md`'s rule is that a surface says what it is for, and a
   conversation with nothing in it says nothing.*                          */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";

import { did, refused, type Did, mustBeVerified } from "./_shape";

/* ⛔ THE PARAMETER IS `to`, NOT `handle`, AND `npm run acts` IS WHY. *It refuses
   any act that takes "handle" as an argument AND reads the session — "an act
   that accepts who is an impersonation hole with a friendly signature".* **The
   rule is exactly right and the name was the whole problem: this argument is
   the OTHER person, never the actor.** *`viewer()` is the only thing that says
   who is acting, and it always will be.* */
export async function reachAMember(to: string, body: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const them = String(to ?? "").trim().toLowerCase();
  const said = String(body ?? "").trim();
  if (!them) return refused("Name who you are reaching.", "refused");
  if (them === who.handle) return refused("You are already in touch with yourself.", "refused");
  if (said.length < 2) return refused("Say something. A room with nothing in it says nothing.", "refused");

  const at = Date.now();
  const out = await tx(async (q) => {
    /* ⛔ THE OTHER MEMBER HAS TO BE A ROW. *`J4`'s ruling: the absence of a
       credential is the boundary between real and invented — so an invented
       handle is not somebody you can reach, and saying so is better than
       writing a room only one person can open.* */
    const you = await q<{ id: string }>(`select id::text as id from members where label = $1`, [them]);
    if (!you.length) return { why: "not-here" as const };

    /* ⛔ AND IF THE TWO OF YOU ALREADY HAVE ONE, IT IS THAT ONE. *A second press
       must not make a second room — `BRIEF-30` `M5`'s outstanding-window rule,
       one object over. The guard is the `WHERE`: a direct room whose membership
       is exactly these two.* */
    const had = await q<{ id: string; label: string }>(
      `select r.id::text as id, r.label
         from rooms r
        where r.kind = 'direct'
          and exists (select 1 from room_members a where a.room_id = r.id and a.member_id = $1::uuid)
          and exists (select 1 from room_members b where b.room_id = r.id and b.member_id = $2::uuid)
          and (select count(*) from room_members c where c.room_id = r.id) = 2
        limit 1`, [who.id, you[0].id]);

    let roomId = had[0]?.id ?? null;
    let label = had[0]?.label ?? "";
    if (!roomId) {
      /* ⚑ THE LABEL IS THE TWO HANDLES, SORTED — so the same pair never makes
         two labels depending on who spoke first, and `unique (label)` is a
         second guard behind the `WHERE` above. */
      const pair = [who.handle, them].sort().join("-");
      label = `dm-${pair}`.slice(0, 60);
      const made = await q<{ id: string }>(
        `insert into rooms (id, label, kind, title)
         values ($1::uuid, $2::text, 'direct', $3::text)
         on conflict (label) do nothing
         returning id::text as id`,
        [uuidv7(at), label, `${who.handle} and ${them}`]);
      if (!made.length) return { why: "refused" as const };
      roomId = made[0].id;
      for (const m of [who.id, you[0].id])
        await q(`insert into room_members (room_id, member_id) values ($1::uuid, $2::uuid)
                 on conflict do nothing`, [roomId, m]);
    }

    await q(
      `insert into messages (id, label, room_id, author, body, at)
       values ($1::uuid, $2::text, $3::uuid, $4::uuid, $5::text, $6::bigint)`,
      [uuidv7(at), `ms-${uuidv7(at).slice(0, 12)}`, roomId, who.id, said, at]);

    return { label, made: !had.length };
  });

  if ("why" in out && out.why === "not-here")
    return refused(`There is nobody here called @${them}.`, "not-here");
  if ("why" in out) return refused("The record refused it — nothing was said.", "refused");

  /* ⚑ `lib/db/rooms.ts` reads live rather than caching, so there is nothing to
     refresh — which is why this act has no `refresh…()` call where `agreeCut`
     and `openARoom` both have one. Driven: its only export is `roomsFor`. */
  return did(
    out.made
      ? `You and @${them} have somewhere to talk, and your first line is in it.`
      : `Said to @${them}, in the room you already had.`,
    `rooms[${out.label}]`, { room: out.label, made: out.made }, "/inbox");
}
