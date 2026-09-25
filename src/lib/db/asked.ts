/* ─── ROUND 36 · N6 · WHAT PEOPLE ASKED FOR AND COULD NOT GET ───────────────

   ⛔ **`cut_turns` WAS BUILT FOR THIS AND NOTHING HAS EVER READ IT TWICE.**
   *`0014_cut_conversation.sql`: "A correction the cutter refused is the most
   interesting turn in the conversation: **it is the sentence that would have
   become a template**." The turns ARE read back — `db/cuts.ts` selects them
   `where cut_id = $1`, into the one cut that owns them — and **nothing anywhere
   reads a refused turn across cuts.***

   ⛔ **A REFUSED TURN IS A `changed` OF NULL.** *`correctCut` writes the turn
   first and the summary of what moved second; a turn the cutter refused carries
   no summary, which is the record saying "this was asked for and did not
   happen".*

   ── ⛔ THE PRIVACY DECISION, AND IT IS THE ONE THIS FILE EXISTS TO STATE ────

   > **The row asks for these to be reachable "by somebody who did not type
   > them". So they are — WITHOUT THE HANDLE THAT TYPED THEM.**

   *Round 26 shut an inbox read-leak and its rule is that a lens takes a viewer.
   A refused correction is a member's own words inside their own draft.* **What
   is useful to whoever writes trades up is the SENTENCE — "I need a zero
   knowledge rollup" — and the name attached to it is not part of that.** ⚑ *So
   this query selects no member, joins no member, and cannot leak one; the
   anonymity is a property of the statement rather than a rule applied after
   it.*                                                                       */
import { sql } from "./pg";

export interface Asked {
  /** the member's own sentence, and nothing about the member */
  body: string;
  /** how many separate cuts it was asked for in */
  times: number;
  at: number;
}

/** ⛔ WHAT THE LIBRARY IS MISSING, NEWEST FIRST AND MOST-ASKED WITHIN A DAY.
 *  *Counted rather than listed: the same ask from six people is the strongest
 *  signal in this table and a flat list buries it.* */
export async function whatWasAskedFor(limit = 12): Promise<Asked[]> {
  const rows = await sql<{ body: string; times: string | number; at: string | number }>(
    `select t.body, count(distinct t.cut_id) as times, max(t.at) as at
       from cut_turns t
      where t.by = 'member' and t.changed is null
      group by t.body
      order by max(t.at) desc
      limit $1::int`, [limit]).catch(() => []);
  return rows.map((r) => ({ body: r.body, times: Number(r.times), at: Number(r.at) }));
}
