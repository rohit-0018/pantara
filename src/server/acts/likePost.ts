"use server";
/* ─── ROUND 23 · G1 · “I like this.” ────────────────────────────────────────

   ⛔ **MOVED HERE FROM `/api/like` UNCHANGED IN BEHAVIOUR.** *Round 21's `D7`
   built it as a route because there was no seam; the seam exists now, and
   `G1`'s own end is that **no second way to write exists anywhere in the
   product**.* **The route is four lines of caller.**

   **THE FIVE RULES, IN ONE FILE:** one act, one file, one named transaction ·
   the viewer is read from the session and is not an argument · the guard is the
   `where` on the delete · it returns what the surface should now show · and it
   is named after the sentence a member would say.                          */
import { sql, tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function likePost(postLabel: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is nobody to count.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const post = (await sql<{ id: string }>(`select id::text as id from posts where label = $1`, [postLabel]))[0];
  if (!post) return refused("That post is not in the record — nothing was counted.", "not-here");

  try {
    const liked = await tx(async (q) => {
      const had = await q<{ n: number }>(
        `select count(*)::int as n from post_likes where post_id = $1 and member_id = $2`,
        [post.id, who.id]);
      if (had[0].n) {
        await q(`delete from post_likes where post_id = $1 and member_id = $2`, [post.id, who.id]);
        return false;
      }
      /* ⛔ ROUND 28 · L5 · AND IT CARRIES ITS MOMENT. *`0024_notices.sql`: this
         table had no `at` at all, so no like could ever answer the bell's one
         question — "would this still have happened, at this moment?"* **The
         1,086 generated pairs keep their `null` and produce no notice.** */
      await q(`insert into post_likes (post_id, member_id, at) values ($1,$2,$3::bigint)`, [post.id, who.id, Date.now()]);
      return true;
    });
    const n = (await sql<{ n: number }>(`select count(*)::int as n from post_likes where post_id = $1`, [post.id]))[0].n;
    /* ⛔ THE COUNT IS THE COUNT OF ROWS, WHICH IS `D7`'s WHOLE SENTENCE — and it
       comes back as DATA rather than as a number in a sentence, because the
       caller draws a figure and not a paragraph. */
    return did(
      liked ? `One of ${n} now.` : `${n} left.`,
      `post_likes[${postLabel},${who.handle}]`,
      { liked, count: n },
    );
  } catch (e) {
    console.error("[pantara] likePost refused:", e);
    return refused("The record refused it — nothing changed.");
  }
}
