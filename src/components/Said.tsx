"use client";
import { motion, useReducedMotion } from "motion/react";

/* ─── ROUND 27 · K1 · THE ANSWER THAT ARRIVED ───────────────────────────────

   ⛔ **ONE MOVEMENT ON THE WHOLE SURFACE, AND IT IS A REAL STATE CHANGE.** *The
   form did not move; something is now true that was not. `STILL.md` rules the
   rest of the door still — "a sign-in form that performs is a sign-in form
   asking to be admired" — and a reset is that with the stakes raised.*

   MOTION SOURCE · `motion://examples/react/exit-animation` (MotionScore S).
   *Height and opacity, `initial`/`animate` set as that example sets them.* ⚑ It
   has no exit here: **this panel does not leave.** *A toast leaves, which is why
   `base-toast` and `radix-toast` came back in the same search and were refused
   in `notes/reset-sources.md` §④ — the thing that arrived is the answer, and the
   answer stays on the page the member is acting on.*

   ⛔ **AT REST IT IS ITS FULL HEIGHT WITH ITS TEXT IN THE SERVED MARKUP** —
   standing rule 1. *A reader with no JavaScript gets the panel, finished, and
   the animation is only the transition into it.* **Under
   `prefers-reduced-motion` it is an instant swap.**

   **AMPLITUDE:** height `0 → auto`, opacity `0 → 1`, 200ms, over warm paper
   `#fbf9f7` — which is the ground this surface is actually served on.

   ⚑ **THE NAME.** *`Arrived.tsx` was taken — by round 22's record page, and a
   first draft of this file overwrote it. The name that was free is the better
   one anyway: this is what the product SAID back.*                          */
export function Said({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.p
      className="fg-said"
      initial={reduced ? false : { height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      transition={{ duration: reduced ? 0 : 0.2, ease: [0, 0, 0.2, 1] }}
      style={{ overflow: "hidden" }}
    >
      <span>{children}</span>
    </motion.p>
  );
}
