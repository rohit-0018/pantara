"use client";
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";

/* MOTION SOURCE · the mark's own passage.
   Keyframe arrays on `fill` and `opacity`, Motion's keyframes syntax, sequenced
   so the four squares hand over to each other. This is the product's identity
   in motion and it is the one animation in the build with no external
   reference by design — the mark is Pantara's, not a reference's.
   SOURCE: Pantara's own identity, DESIGN.md · the mark. Reduced motion holds
   every square at its resting fill, which is the mark as drawn. */

/* THE MARK, WORKING HARDER.
   The logo is four rounded squares on ink-violet: one persimmon, one confirm
   green, two empty. That is the whole product in one glyph — work placed on a
   grid, some of it done. So it stops being only a logo:

     MarkLoop   the rail's mark, which plays the loop when you approach it:
                a slot fills persimmon (asked), turns green (confirmed), clears
     MarkGrid   the same grid at any size, with any number of slots filled —
                the empty state, an arrival, a progress reading
     MarkRule   two squares as a section marker, so a heading carries the
                identity without a badge

   And the colours become a stated system rather than a coincidence:
     persimmon    the one thing to do
     confirm      both parties said it was done
     ink-violet   the ground everything sits on
     the gradient between persimmon and confirm is reserved for one thing only —
     the passage from asked to confirmed. It appears nowhere else. */

export const LOOP_GRAD = "linear-gradient(100deg, var(--color-brand), var(--color-verified))";

export function MarkLoop({ size = 30 }: { size?: number }) {
  const reduced = useReducedMotion();
  const [on, setOn] = React.useState(false);
  const cell = (x: number, y: number) => ({ x, y, width: 8.5, height: 8.5, rx: 2.6 });
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden style={{ display: "block" }}
      onMouseEnter={() => setOn(true)} onMouseLeave={() => setOn(false)}>
      <rect width="32" height="32" rx="10" fill="var(--color-brand-deep)" />
      <motion.rect {...cell(7, 7)} fill="var(--color-brand)"
        animate={reduced ? {} : { fill: on ? ["#ff4d2e", "#ff4d2e", "#1f9d63"] : "#ff4d2e" }}
        transition={{ duration: 0.9, times: [0, 0.45, 1] }} />
      <motion.rect {...cell(16.5, 16.5)} fill="var(--color-verified)"
        animate={reduced ? {} : { opacity: on ? [1, 0.24, 1] : 1 }}
        transition={{ duration: 0.9, times: [0, 0.4, 1] }} />
      <motion.rect {...cell(16.5, 7)} fill="#fff"
        animate={reduced ? { opacity: 0.24 } : { opacity: on ? [0.24, 1, 0.24] : 0.24 }}
        transition={{ duration: 0.9, times: [0, 0.5, 1], delay: 0.08 }} />
      <motion.rect {...cell(7, 16.5)} fill="#fff"
        animate={reduced ? { opacity: 0.24 } : { opacity: on ? [0.24, 0.24, 1] : 0.24 }}
        transition={{ duration: 0.9, times: [0, 0.5, 1], delay: 0.16 }} />
    </svg>
  );
}

/** The mark's grid at any size. `filled` slots carry the mark's own colours. */
export function MarkGrid({
  size = 56, n = 2, filled = [0], tint, drop, flat,
}: { size?: number; n?: number; filled?: number[]; tint?: string; drop?: boolean; flat?: boolean }) {
  const reduced = useReducedMotion();
  const pad = size * 0.22, gap = size * 0.055;
  const cell = (size - pad * 2 - gap * (n - 1)) / n;
  const r = cell * 0.3;
  const cells = Array.from({ length: n * n }, (_, i) => i);
  const COL = ["var(--color-brand)", "var(--color-verified)"];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden style={{ display: "block", flex: "0 0 auto" }}>
      {!flat && <rect width={size} height={size} rx={size * 0.31} fill={tint ?? "var(--color-brand-deep)"} />}
      {cells.map((i) => {
        const col = i % n, row = Math.floor(i / n);
        const on = filled.includes(i);
        const k = filled.indexOf(i);
        return (
          <motion.rect key={i}
            x={pad + col * (cell + gap)} y={pad + row * (cell + gap)}
            width={cell} height={cell} rx={r}
            fill={on ? COL[k % COL.length] : "#fff"}
            initial={drop && !reduced ? { opacity: 0, y: -6 } : false}
            animate={{ opacity: on ? 1 : flat ? 0.16 : 0.24, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 22, delay: drop ? i * 0.05 : 0 }}
          />
        );
      })}
    </svg>
  );
}

/** Two squares before a heading. The identity, without a badge. */
export function MarkRule({ tone }: { tone?: string }) {
  return (
    <span aria-hidden style={{ display: "inline-flex", gap: 2, alignItems: "center", flex: "0 0 auto" }}>
      <span style={{ width: 5, height: 5, borderRadius: 1.5, background: tone ?? "var(--color-brand)" }} />
      <span style={{ width: 5, height: 5, borderRadius: 1.5, background: "var(--color-verified)" }} />
    </span>
  );
}

/* ⛔ ROUND 28 · L5 · THE APP MARK, MOVED HERE OUT OF `Shell.tsx`.
   *Two client components import it, and a module a client component imports one
   symbol from is a module whose whole graph goes to the browser — which is how
   `Shell` importing the bell put PGlite in the browser chunk.* **This file
   imports nothing but React, which is why it is a safe home.** */
export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden style={{ display: "block" }}>
      <rect width="32" height="32" rx="10" fill="var(--color-brand-deep)" />
      <rect x="7" y="7" width="8.5" height="8.5" rx="2.6" fill="var(--color-brand)" />
      <rect x="16.5" y="16.5" width="8.5" height="8.5" rx="2.6" fill="var(--color-verified)" />
      <rect x="16.5" y="7" width="8.5" height="8.5" rx="2.6" fill="#fff" opacity="0.24" />
      <rect x="7" y="16.5" width="8.5" height="8.5" rx="2.6" fill="#fff" opacity="0.24" />
    </svg>
  );
}

