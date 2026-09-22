"use client";
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { useMotionUITheme } from "./motion-ui/ui-theme";
import { DOMAIN_HUE } from "@/lib/palette";
import type { DraftBrick } from "@/lib/types";
import { JOURNEY } from "@/lib/making";

/* ─── ROUND 9V · V-F3 · THE SHAPE, MORPHED — the Workshop's signature ─────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. The Workshop's whole claim is in three
   figures on three cards: the same nine jobs take **20 weeks in order** and
   **9 weeks run wide**, for the same £281,000. That is the product's argument
   about ordering work, and it was three numbers a reader had to compare by
   memory across two hundred pixels.

   So the nine jobs are drawn once, as tiles on a week axis, and switching cut
   MOVES THEM. Each tile keeps its `layoutId` across the change, so the column
   of nine in order opens into three lanes of three in front of you — the same
   work, rearranged, and the twenty weeks becoming nine as a distance rather
   than as a digit.

   ⚑ ONE BRICK DOES NOT MORPH, AND THAT IS CORRECT. The one-brick cut is a
   different job with a different sequence number — it is the whole objective
   carried by one person, not nine jobs stacked — so there is nothing for the
   nine tiles to become. It cross-fades. A layout animation between two things
   that are not the same thing is the surface asserting a continuity the record
   does not have.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION: choosing how to
   cut the work, and removing a job from the draft. Delete a job and its tile
   leaves, the lane it was holding closes, and the rank columns behind it move
   up — which is the same arithmetic the cards' own week figure runs.

   MOTION SOURCE · Motion's shared-layout animation, motion://examples/react/
   shared-layout-animation (MotionScore S): `layout` plus a stable `layoutId` on
   each tile, so the element that was in column four IS the element that arrives
   in column two. Nothing fades and re-appears; it travels.

   ⛔ AT REST THE CHOSEN CUT'S PLAN IS FULLY DRAWN in the served markup, at its
   true column positions. There is no entrance: the plan is the answer to the
   question above it, and an answer that assembles itself is an answer you have
   to wait for.                                                                 */

export function CutPlan({ bricks, hue, weeks }: {
  bricks: DraftBrick[];
  hue: string;
  /** ⛔ ROUND 20 · W5 · null when the record is too thin to state a duration —
   *  the same bar money has always obeyed. */
  weeks: number | null;
}) {
  const reduced = useReducedMotion();
  const theme = useMotionUITheme();
  const still = !!reduced || theme.minimal;

  /* the rank of a job is the longest chain of dependencies behind it — the same
     walk `CutGlyph` runs, because two definitions of "which week" on one screen
     is the fault this product has fixed twice */
  const bySeq = new Map(bricks.map((r) => [r.seq, r]));
  const rank = (seq: number, seen = new Set<number>()): number => {
    const r = bySeq.get(seq);
    if (!r || !r.dependsOn.length || seen.has(seq)) return 0;
    seen.add(seq);
    return 1 + Math.max(...r.dependsOn.map((d) => rank(d, seen)));
  };

  const cols: DraftBrick[][] = [];
  for (const r of bricks) { const d = rank(r.seq); (cols[d] ??= []).push(r); }
  const lanes = Math.max(1, ...cols.map((c) => c?.length ?? 0));

  if (!bricks.length) {
    return (
      <span className="cp-none">
        Every job has been taken out of this cut. Put one back, or change the sentence and cut it again —
        an empty block is not a plan, it is a deleted one.
      </span>
    );
  }

  return (
    <div className="cp" style={{ ["--cp-hue" as string]: hue }}>
      <div className="cp-head">
        <span className="eyebrow">The plan, drawn</span>
        <span className="cp-say">
          <b>{cols.length}</b> {cols.length === 1 ? "step" : "steps"} deep · <b>{lanes}</b> at once ·{" "}
          {/* ⛔ ROUND 20 · W5 · A DURATION THE RECORD CANNOT SUPPORT IS ABSENT,
              NOT ZERO AND NOT A GUESS. Below three finished journeys there is
              nothing to state, and saying so is the answer. */}
          {weeks === null
            ? <i className="cp-thin">no duration — under three finished jobs to measure</i>
            : <><b>{weeks}</b> weeks</>}
        </span>
      </div>

      {/* ⛔ ROUND 20 · W5 · THE FIGURE CARRIES WHERE IT CAME FROM, the way
          the price beside it has since this file was written. Until today
          every duration here came from `WEEK_PER_JOB = 2.2`, a constant with
          no source, which understated the record by 2.86×. */}
      <span className="cp-from">
        {weeks === null
          ? <>The record holds under three finished jobs of this shape.</>
          : <>{JOURNEY.days}d is the median whole job in this record — posted to verified,
             over {JOURNEY.n.toLocaleString()} that finished one. Pooled, because the kind of
             work does not predict how long it takes.</>}
      </span>

      <div className="cp-grid" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(96px, 1fr))` }}>
        {cols.map((col, i) => (
          <div key={i} className="cp-col">
            <span className="cp-when">{i === 0 ? "can start now" : `after step ${i}`}</span>
            {(col ?? []).map((r) => (
              /* ⛔ THE TILE WEARS ITS FIELD'S HUE, NOT THE ROOM'S. Twelve domain
                 hues are this product's signature and a plan of nine jobs is
                 exactly where they earn their keep: the reader can see that the
                 two Legal jobs are in different steps without reading a word.
                 The Workshop's own brown was on all nine and said nothing. */
              <motion.div key={r.seq} layout={!still} layoutId={still ? undefined : `cp-${r.seq}`}
                transition={{ type: "spring", stiffness: theme.transitions.signature.stiffness, damping: theme.transitions.signature.damping }}
                className="cp-tile" style={{ ["--cp-hue" as string]: DOMAIN_HUE[r.domain]?.solid ?? hue }}>
                <span className="cp-type">{r.typeCode}</span>
                <span className="cp-title">{r.title}</span>
              </motion.div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
