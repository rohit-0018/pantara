"use client";
import * as React from "react";
import { motion, useInView, useMotionTemplate, useSpring, useTransform } from "motion/react";

/* ─── ROUND 13 · §④ · HOW FAR PAST THE BAR YOU ARE ───────────────────────────

   ⛔ THE CLAUSE ROW SAID `92 / 70` AND LEFT THE READING TO YOU. A society's
   door is a set of numeric thresholds, and the only question anybody has at it
   is not "what are the two numbers" but "how far off am I". Two numbers in a
   row, one over the other, is the schema again — this time in figures.

   MOTION SOURCE · `useMotionTemplate`,
   motion://docs/react/react-use-motion-template, with `useSpring` and
   `useInView`. One motion value — where you are on the track — is interpolated
   into a live `linear-gradient()` string, so the fill and the marker are
   driven by the same number rather than by two rules that can disagree.
   `useMotionTemplate` had ZERO uses in this product.

   ⛔ AND THE TRAVEL IS THE SURPLUS. The fill sweeps from the BAR'S position to
   YOURS, so the length of the animation is literally the amount by which you
   clear it — a member at 92 against a bar of 70 watches a long sweep, one at
   71 watches almost none, and one who is short watches it run backwards. That
   is a mechanism whose amplitude carries the meaning instead of decorating it.

   AMPLITUDE, declared and measured (F2) · the sweep travels
   |your value − the bar| as a share of the track, up to the full width of the
   panel. On `/society/assurance` against a bar of 8 delivered and 70 standing
   that is 31% and 24% of the track. A row where you exactly meet the bar
   animates by zero, and that is correct rather than dead.

   ⛔ AT REST BOTH MARKS ARE ALREADY DRAWN — the bar where the bar is, you where
   you are, each labelled, with the figures as text beside them. Nothing starts
   blank, nothing starts in the wrong place, and with no JavaScript the row is a
   complete and honest reading. The sweep is the only thing that waits. */

export function BarGauge({ label, need, have, unit }: {
  label: string;
  need: number;
  have: number;
  unit?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const ok = have >= need;

  /* the track runs to whichever is larger, with a little headroom, so both
     marks are always on it and neither is ever pinned to an edge */
  const top = Math.max(need, have) * 1.18 || 1;
  const barAt = (need / top) * 100;
  const youAt = (have / top) * 100;

  const swept = useSpring(barAt, { stiffness: 120, damping: 22, restDelta: 0.1 });
  React.useEffect(() => { if (inView) swept.set(youAt); }, [inView, youAt, swept]);

  const fillFrom = useTransform(swept, (v) => Math.min(v, barAt));
  const fillTo = useTransform(swept, (v) => Math.max(v, barAt));
  const tint = ok ? "var(--color-verified)" : "var(--color-brand)";
  const background = useMotionTemplate`linear-gradient(90deg, transparent 0%, transparent ${fillFrom}%, ${tint} ${fillFrom}%, ${tint} ${fillTo}%, transparent ${fillTo}%)`;

  return (
    <div ref={ref} className="bg-row" data-ok={ok ? "" : undefined}>
      <span className="bg-label">{label}</span>
      <span className="bg-track">
        <motion.span aria-hidden className="bg-fill" style={{ background }} />
        <span aria-hidden className="bg-mark bg-mark-bar" style={{ left: `${barAt}%` }} />
        <span aria-hidden className="bg-mark bg-mark-you" style={{ left: `${youAt}%` }} />
      </span>
      <span className="fig bg-read">
        <b>{have}{unit}</b>
        <span>{ok ? `bar is ${need}${unit ?? ""}` : `${need - have}${unit ?? ""} short of ${need}${unit ?? ""}`}</span>
      </span>
    </div>
  );
}
