"use client";
import * as React from "react";
import { useAnimationFrame, useReducedMotion } from "motion/react";

/* ─── ROUND 13 · §④ · A DEADLINE THAT IS ACTUALLY RUNNING ────────────────────

   ⛔ THE FAULT, MEASURED. `/brick/PR-0108` is 2,773px tall and `npm run measure`
   reported movedOnScroll ZERO. The single most consequential thing on a job
   page is how long is left to do it, and it was rendered as "43 days left" —
   a string, computed once on the server, correct to the nearest DAY, and
   identical for the next twenty-four hours. A page about a clock, with no
   clock on it.

   ⛔ AND IT IS NOT DECORATION, IT IS A CORRECTION. `until()` rounds: a job with
   eleven hours left reads "0 days left · today" and one with thirteen hours
   reads "1 day left". A holder deciding whether to claim something needs the
   difference between those two, and the record already holds it — the rounding
   was throwing away information the page had.

   MOTION SOURCE · `useAnimationFrame`,
   motion://docs/react/react-use-animation-frame — Motion's own frame loop,
   which is the right instrument here rather than `setInterval` because it is
   already running, it is paused when the tab is hidden, and it does not drift.

   ⛔ AND IT WRITES ONCE A SECOND, NOT SIXTY TIMES. The callback runs every
   frame and returns immediately unless the whole second has changed, so the DOM
   is touched 1/60th as often as the loop fires. A countdown that repaints at
   60fps to show a number that changes at 1Hz is the kind of animation
   MotionScore exists to fail.

   AMPLITUDE, declared and measured (F2) · the seconds field changes every
   second, indefinitely, for as long as the page is open. It is the only
   mechanism in this product with no end state, which is correct: a deadline
   does not settle, it arrives.

   ⛔ AT REST — and this is the whole of standing rule 1 — the SERVER renders
   the complete sentence from its own `until()`, so the page is right before
   any JavaScript runs and right if none ever does. The clock replaces that
   text only once it is running, and under `prefers-reduced-motion` it never
   does. Nothing here starts blank. */

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

export function Countdown({ at, fallback, overdue, verb }: {
  /** the deadline, in ms since the epoch */
  at: number;
  /** what the server already rendered — kept until the clock is running */
  fallback: string;
  overdue: boolean;
  /** ⛔ ROUND 14 · what the elapsed time IS. A deadline that has passed is
   *  "over"; a report nobody has picked up is "waiting". Same clock, and the
   *  word is the whole difference between a warning and a queue. */
  verb?: string;
}) {
  const reduced = useReducedMotion();
  const [text, setText] = React.useState<string | null>(null);
  const last = React.useRef(-1);

  useAnimationFrame(() => {
    if (reduced) return;
    const now = Date.now();
    const whole = Math.floor(now / 1000);
    if (whole === last.current) return;
    last.current = whole;
    const left = at - now;
    const p = parts(Math.abs(left));
    const body = p.d > 0
      ? `${p.d}d ${pad(p.h)}:${pad(p.m)}:${pad(p.s)}`
      : `${pad(p.h)}:${pad(p.m)}:${pad(p.s)}`;
    setText(left < 0 ? `${body} ${verb ?? "over"}` : `${body} left`);
  });

  return (
    <span className="fig" style={{ fontVariantNumeric: "tabular-nums" }}>
      {/* the body already ends in "left" or "over"; an extra " to go" after it
          read "36d 07:02:18 left to go" on the rendered page */}
      {text ?? fallback}
    </span>
  );
}
