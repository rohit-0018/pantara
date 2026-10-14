/* ─── ROUND 12 · G16 + G19 · THE FOUR MARKS, AS A LADDER ─────────────────────

   ⛔ DESIGNED, NOT TYPED. `notes/geo-references.md` ⑤:

   > **Linear · project statuses** — refero `176eb554-d134-47c1-acc9-9f589fb67cbe`,
   > opened. Five states as rows. Each has a **coloured ring** in its own hue, a
   > name, and a count of what is in it. ⛔ **ONLY ONE OF THE FIVE CARRIES A
   > SENTENCE** — *QA/Testing: the project is undergoing quality assurance…* —
   > because only one of the five needs explaining. The group bands behind them
   > are flat grey and say nothing.

   ⛔ WHAT IS TAKEN, AND WHAT IS CHANGED. The ring and the count, exactly. The
   prose is NOT restricted to one row here, because all four of these marks need
   explaining to somebody reading them for the first time — but the RING is what
   distinguishes them, never a ground: *a ground on every member of a set
   distinguishes nothing and is paint* (`ROUND-14` §②).

   ⚑ AND `moved-with-control` GETS THE DEEPEST RING. It is the mark that tells
   somebody their money did nothing, and it is the only one anybody has an
   incentive to look away from. */
import * as React from "react";
import type { RetestLadder as Ladder, RetestMark } from "@/lib/geo/retest";
import { Refusal } from "@/components/prim";

/* one hue, four depths — the surface's own Jade, deepest where the reading is
   hardest to hear */
const RING: Record<RetestMark, string> = {
  moved: "var(--color-verified-deep)",
  "moved-with-control": "var(--color-ink)",
  flat: "var(--color-ink-3)",
  unreadable: "var(--color-ink-4)",
};

const NAME: Record<RetestMark, string> = {
  moved: "Moved",
  "moved-with-control": "Moved, and so did the control",
  flat: "Flat",
  unreadable: "Unreadable",
};

export function RetestLadder({ ladder }: { ladder: Ladder }) {
  return (
    <div className="rt-ladder">
      {ladder.marks.map((row) => (
        <div key={row.mark} className="rt-row">
          <span aria-hidden className="rt-ring" style={{ borderColor: RING[row.mark] }} />
          <span className="rt-name">
            {NAME[row.mark]}
            <i>{row.what}</i>
          </span>
          {/* ⛔ `--color-ink-4` measured 2.09:1 on a zero at 20px and the floor
              is 3. A count of nothing is still a figure somebody reads — ink-3
              is the quiet one that passes. */}
          <span className="rt-n fig" style={{ color: row.n ? "var(--color-ink)" : "var(--color-ink-3)" }}>
            {row.n}
          </span>
        </div>
      ))}
      {/* ⛔ G19 · IT COUNTS AND IT DOES NOT CONCLUDE. `/consensus` refuses every
          figure it cannot source; a section that drew a conclusion from one
          settled retest would be the one surface on this platform arguing with
          its own standard. */}
      {ladder.refusal && (
        <Refusal label="Not a reading yet">
          {ladder.refusal} A retest mark is terminal in any case — it never feeds a price, a ranking or anybody's standing,
          because the moment it does it is a number worth gaming.
        </Refusal>
      )}
    </div>
  );
}
