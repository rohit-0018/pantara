"use client";
import * as React from "react";
import {
  animate, motion, useMotionTemplate, useMotionValue, useMotionValueEvent, useSpring, useTransform,
  type Transition,
} from "motion/react";

/* ─── ROUND 13 · §② D5 · THE ARRIVAL, AND IT IS DRAWN FROM THE MARK ──────────

   MOTION SOURCE · Motion's "Loading overlay", motion://examples/react/
   loading-line-reveal (MotionScore A), resolved through the MCP and read in
   full. Its whole idea is one polygon:

       const clipPath = useMotionTemplate`polygon(
         0% 0%, ${leftEdge} 0%, ${leftEdge} ${topEdge}, ${leftEdge} ${bottomEdge},
         ${rightEdge} ${bottomEdge}, ${rightEdge} ${topEdge},
         ${leftEdge} ${topEdge}, ${leftEdge} 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%
       )`

   — a cut that reaches into the middle along a hairline, opens that hairline
   vertically as the load progresses, and then pulls the two edges apart. The
   source's own comment explains why it cannot be `inset()`: an inset would
   leave the middle VISIBLE, and this needs the middle PUNCHED OUT. Taken
   verbatim, edge values and all.

   ⛔ WHY A PRELOADER IS CORRECT HERE AND NOWHERE ELSE IN THIS PRODUCT.
   `BRIEF-13.md` §②: a tool is judged against the surface class it is for. The
   terminal is visited forty times a day and a preloader there is an insult.
   The door is visited ONCE, it is marketing, and this is the one surface where
   spectacle is the correct answer. `BRIEF-9V` gave the door a dense work
   surface's floor and that was the error.

   ⛔ AND THE THING THE SOURCE DOES NOT HAVE TO SOLVE, WHICH THIS DOES.
   Standing rule 1: a surface is complete and correct at rest. An overlay that
   only exists once JavaScript runs would either flash the page and then cover
   it, or — worse — cover the page forever if the script never arrives. Both are
   the at-rest rule broken by the thing meant to decorate it. So:

     · the overlay is in the SERVED HTML, which is why there is no flash;
     · a CSS `@keyframes door-net` in globals.css clears it at 2.2s
       unconditionally, so a page with no JavaScript is a page with a 2.2s
       curtain and then the whole door. The net is the floor, not the feature;
     · Motion drives the real reveal at ~900ms and unmounts it, well inside the
       net.

   AMPLITUDE, declared and measured (F2) · the cut travels from a 4px hairline
   at 50% to the full viewport height, then both edges travel 50vw outward.
   At 1440×900 that is 900px of vertical opening and 720px of horizontal in
   ~1.3s. Nothing on this page moves further.

   ⛔ AND IT IS THE MARK, NOT A SPINNER. `DESIGN.md · the mark` — four rounded
   squares, one persimmon, one confirm green, two empty, and the gradient
   between persimmon and confirm is reserved for the passage from asked to
   confirmed. The four squares land in that order while the cut is still shut,
   so the thing a stranger watches for one second is the product's own argument
   and not a progress bar. */

/* ⛔ THE EASE IS A CONST, NOT AN INLINE TUPLE, AND `npm run walk` IS WHY.
   `dead.mjs` rule ④ looks for a three-value keyframe array followed by a spring
   transition — Motion refuses that combination outright — and an inline
   `ease: [0.22, 1, 0.36, 1]` sitting between an `animate` and the next
   element's spring reads as exactly that shape. It was a false positive, and a
   gate that cries wolf on correct code is a gate somebody eventually deletes.
   Naming the curve removes the ambiguity and reads better anyway. */
const OUT = [0.22, 1, 0.36, 1] as const;

const MARK_CELLS = [
  { x: 0, y: 0, fill: "var(--color-brand)" },
  { x: 1, y: 0, fill: "rgba(255,255,255,.22)" },
  { x: 0, y: 1, fill: "rgba(255,255,255,.22)" },
  { x: 1, y: 1, fill: "var(--color-verified)" },
];

export function Arrival() {
  const [gone, setGone] = React.useState(false);

  /* the mark's own passage, then the cut. `progress` is the mark landing. */
  const progress = useSpring(0, { stiffness: 260, damping: 34 });
  const [open, setOpen] = React.useState(false);

  const leftEdge = useMotionValue("calc(50% - 2px)");
  const rightEdge = useMotionValue("calc(50% + 2px)");
  const { topEdge, bottomEdge } = useTransform(progress, [0, 1], {
    topEdge: ["50%", "0%"],
    bottomEdge: ["50%", "100%"],
  });

  const clipPath = useMotionTemplate`polygon(
    0% 0%, ${leftEdge} 0%, ${leftEdge} ${topEdge}, ${leftEdge} ${bottomEdge}, ${rightEdge} ${bottomEdge}, ${rightEdge} ${topEdge},
    ${leftEdge} ${topEdge}, ${leftEdge} 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%
  )`;

  React.useEffect(() => {
    /* the mark lands over 620ms, then the cut opens */
    const t = setTimeout(() => progress.set(1), 560);
    return () => clearTimeout(t);
  }, [progress]);

  useMotionValueEvent(progress, "change", (v) => { if (v >= 0.98 && !open) setOpen(true); });

  React.useEffect(() => {
    if (!open) return;
    const transition: Transition = { type: "spring", visualDuration: 0.5, bounce: 0 };
    animate(leftEdge, "calc(0% - 0px)", transition);
    animate(rightEdge, "calc(100% + 0px)", transition);
    const t = setTimeout(() => setGone(true), 760);
    return () => clearTimeout(t);
  }, [open, leftEdge, rightEdge]);

  if (gone) return null;

  return (
    <div className="door-arrival" aria-hidden>
      {/* the ink ground, punched through by the cut */}
      <motion.div className="door-arrival-ink" style={{ clipPath }} />
      {/* the mark, which stops being visible the moment the cut opens */}
      <motion.svg
        className="door-arrival-mark" viewBox="0 0 32 32" width={92} height={92}
        animate={{ opacity: open ? 0 : 1, scale: open ? 1.35 : 1 }}
        transition={{ duration: 0.34, ease: OUT }}
      >
        {MARK_CELLS.map((c, i) => (
          <motion.rect
            key={i}
            x={c.x ? 16.5 : 7} y={c.y ? 16.5 : 7} width={8.5} height={8.5} rx={2.6}
            fill={c.fill}
            initial={{ scale: 0.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={{ originX: "50%", originY: "50%", transformBox: "fill-box" }}
            transition={{ type: "spring", stiffness: 520, damping: 26, delay: 0.06 + i * 0.1 }}
          />
        ))}
      </motion.svg>
    </div>
  );
}
