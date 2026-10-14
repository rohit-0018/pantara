"use server";
/* ─── ROUND 28 · L5 · “I have seen these.” ──────────────────────────────────

   ⛔ **THE ROW: "read state is stored, so a notice read on one device is read on
   the other."** *A `localStorage` key would have been four lines and would have
   been `L1`'s finding again one round later — the thing that looked like a
   declaration and was one browser-global nobody else could read.*

   **THE FIVE RULES, IN ONE FILE:** one act, one file, one statement · the
   viewer is read from the session and is not an argument · the guard is the
   `where`, which here is that `member_id` comes from the session and from
   nowhere else · it returns what the surface should now show · and it is named
   after the sentence a member would say.

   ⚑ **IT TAKES THE IDS RATHER THAN A WATERMARK.** *A "seen up to" timestamp
   cannot express reading one notice and leaving the one beneath it, and the
   row's own end is that pressing ONE notice takes you to ONE thing.*
   ⛔ **AND IT WRITES NO NOTICE.** *There is no notices table — `lib/db/notices.ts`
   carries why, and it is the law's only real defence: a table of notices is a
   table somebody can insert into for a reason that is not a row.*        */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { did, refused, type Did } from "./_shape";

/* the panel holds twelve; a caller asking for more than that is not the panel. */
const CAP = 40;

export async function readNotices(ids: string[]): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is nothing of yours to mark.", "nobody");

  /* ⚑ NO `mustBeVerified` HERE, AND IT IS DELIBERATE. *`J3`'s rule is that an
     unverified account may READ and may not ACT — and marking what YOU have
     read changes nothing anybody else can see. Gating it would leave a member
     with a bell they can open and a count they can never clear.* */
  const list = [...new Set((ids ?? []).map(String).filter(Boolean))].slice(0, CAP);
  if (!list.length) return did("Nothing to mark.", undefined, { read: 0 });

  const at = Date.now();
  try {
    /* ⛔ ONE STATEMENT. *`unnest` turns the array into rows so this is a single
       insert rather than a loop of them — `npm run acts` counts calls, and a
       loop here would be `CAP` writes wearing one act's name.* */
    await sql(
      `insert into notice_read (member_id, notice, at)
       select $1::uuid, n, $3::bigint from unnest($2::text[]) as n
       on conflict (member_id, notice) do nothing`,
      [who.id, list, at]);
    return did(
      list.length === 1 ? "Read." : `${list.length} read.`,
      undefined,
      { read: list.length },
    );
  } catch (e) {
    console.error("[pantara] readNotices refused:", e);
    return refused("The record refused it — the bell is unchanged.");
  }
}
