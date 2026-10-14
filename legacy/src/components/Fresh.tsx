"use client";
/* ─── ROUND 31 · P3 · WHAT A SURFACE SHOWS BEFORE ANYTHING HAS HAPPENED ─────

   ── THE COMPOSITION · `notes/fresh-sources.md` ② ───────────────────────────
   > **refero `pages/830fe238`, Linktree's Monetization, image opened.** *An
   > empty earnings dashboard, and under one sentence, two controls side by
   > side:* **"Pick a product to share"** *in the brand fill —* **the act that
   > would put something there** *— beside* **"Show sample data"**, *quiet and
   > outlined.*
   > ⛔ **THE SECOND CONTROL IS THE WHOLE ROW.** *`BRIEF-31` `P3`: the fixture is
   > not the enemy and stays fully usable — this removes a lie, not a fixture.*
   > **Sample data is a thing you ASK FOR, never a thing you are handed and left
   > to assume is yours.**
   > ⚑ *And the true figure is not hidden: that rail reads `$0.00` beside "Earn".
   > Zero is stated, not suppressed — his own ruling, that a fresh empty account
   > is normal.*

   ⚑ **WHAT IS REFUSED FROM THE REFERENCE:** *GoFundMe and DoorDash centre an
   illustration; this product has no illustration vocabulary and inventing one
   here would be a new asset class in a commit about honesty.* **`Empty` already
   draws the mark's own grid, unfilled — the product's existing answer to
   "nothing placed".**

   MOTION SOURCE · `motion://examples/react/animate-presence-modes` (MotionScore
   S) — `mode="wait"`: one child leaves before the next arrives, which is a body
   swapping between "nothing yet" and the fixture a member asked to see.
   ⛔ **RULE 1: THE RESTING STATE IS THE TRUE ONE.** *The sentence and its two
   controls are complete and legible before any transition fires; the fixture is
   what animates IN, on a press, because it is the thing that was asked for.* */
import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Empty, Btn } from "./prim";

export function Fresh({
  title, says, act, actLabel, children,
}: {
  /** what is not here yet, in the product's own words */
  title: string;
  /** and what would put something here */
  says: React.ReactNode;
  /** where the act that fills it lives */
  act?: string;
  actLabel?: string;
  /** the fixture, drawn only when a member asks for it */
  children?: React.ReactNode;
}) {
  const [showing, setShowing] = React.useState(false);
  const reduced = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      {showing && children ? (
        <motion.div key="sample"
          initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
          exit={reduced ? {} : { opacity: 0, y: -4 }} transition={{ duration: 0.18 }}>
          {/* ⛔ THE LABEL TRAVELS WITH THE SAMPLE AND CANNOT BE SCROLLED PAST.
              *A member who asked to see it still has to be able to tell it from
              their own record a minute later.* */}
          <div className="fr-sample-bar">
            <span>This is what it looks like with work in it. None of it is yours, and none of it is real.</span>
            <button type="button" className="fr-hide" onClick={() => setShowing(false)}>Hide it</button>
          </div>
          <div className="fr-sample" aria-label="sample data, not this account's record">{children}</div>
        </motion.div>
      ) : (
        <motion.div key="empty"
          initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }}
          exit={reduced ? {} : { opacity: 0 }} transition={{ duration: 0.18 }}>
          <Empty title={title}>{says}</Empty>
          <div className="fr-acts">
            {act && <Btn href={act} tone="brand" size="sm">{actLabel ?? "Start something"}</Btn>}
            {children && (
              <button type="button" className="fr-show" onClick={() => setShowing(true)}>
                Show what this looks like with work in it
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
