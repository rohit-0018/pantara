"use client";

/* ─── ROUND 18 · S16 · THE ONE MOVEMENT THE STUDIO EARNS ─────────────────────

   ⛔ S16 NAMES THREE: *a dependency unlocking when its predecessor closes · a
   brick changing hands · a block assembling from its pieces.* **Two of them are
   transitions the seeded record does not make**, and round twelve settled what
   to do about that: a mechanism that fires on an entrance is decoration, and
   one that fires on a real act is a mechanism. `STILL.md` carries the two that
   were refused and why.

   ⚑ THE ONE THAT IS REAL IS READING A LIST OF DATES. A project with eight open
   jobs has eight deadlines in one column, and the question a reader is actually
   answering is *which of these am I looking at*.

   ── `motion://examples/react/scroll-highlight` (MotionScore S) ──────────────

   `onViewportEnter` with a `viewport.margin` that covers a STRIP of the screen
   rather than all of it — `-28% 0px -68% 0px` is a reading band a third of the
   way down — driving React state. **Distinct from `whileInView`, which is a
   prop that animates and knows nothing**: this sets state, so the row can carry
   a fact and not only a style.

   ⛔ AND WHAT IS REFUSED FROM IT IS THE STYLING, WHICH IS §④ EXACTLY. The
   example dims every other item to `opacity: 0.3`. On a list of dates and
   overdue counts that would put every row a reader is NOT on below its contrast
   floor, and standing rule 1 says a surface is complete and legible AT REST.
   **Nothing dims. The row in the band gains a rule in the brand and its date
   goes to full ink; every other row stays exactly as legible as it was.** */

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { StateMark } from "./prim";

export interface WhenRow {
  code: string;
  title: string;
  state: string;
  day: string;
  days: number;
  overdue: boolean;
}

export function StudioWhen({ rows }: { rows: WhenRow[] }) {
  const [here, setHere] = React.useState<string | null>(null);
  const reduced = useReducedMotion();

  return (
    <>
      {rows.map((r) => (
        <motion.div
          key={r.code}
          initial={false}
          onViewportEnter={reduced ? undefined : () => setHere(r.code)}
          /* the reading band: a strip a third of the way down, not the screen */
          viewport={{ margin: "-28% 0px -68% 0px", amount: "some" }}
        >
          <Link
            href={`/brick/${r.code}`}
            className="st-when"
            data-over={r.overdue ? "" : undefined}
            data-here={here === r.code ? "" : undefined}
          >
            <StateMark state={r.state as never} size="sm" />
            <span className="st-when-t">{r.title}</span>
            <span className="fig st-when-d">{r.day}</span>
            <span className="fig st-when-n">{r.overdue ? `${Math.abs(r.days)}d over` : `${r.days}d left`}</span>
          </Link>
        </motion.div>
      ))}
    </>
  );
}
