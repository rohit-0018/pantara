"use client";
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";

/* ─── §AH2 · A DEPENDENCY, DRAWN ─────────────────────────────────────────────

   SOURCE: Motion's line-drawing values — `pathLength`, `pathSpacing`,
   `pathOffset` — documented at motion://docs/react/react-svg-animation and
   demonstrated at https://examples.motion.dev/react/path-drawing. A path is
   given `pathLength: 0` and animated to `1`, which draws it end to end without
   knowing its length.

   ⛔ AT REST THE GRAPH IS WHOLE. Every edge's resting `pathLength` is 1: the
   served markup carries a finished graph, the draw is an arrival on top of it,
   and under `prefers-reduced-motion` no edge animates at all. A reader who
   never triggers the animation sees the same structure as one who does.

   An edge whose predecessor has CLOSED is solid — that dependency is satisfied
   and the job behind it can start. An edge still waiting is dashed, using the
   same `pathLength` machinery via `strokeDasharray`, so the two read apart at
   a glance and in print.                                                     */

export function TieDraw({ width, height, edges }: {
  width: number; height: number;
  edges: { d: string; closed: boolean; key: string }[];
}) {
  const reduced = useReducedMotion();
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden
      style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "visible" }}>
      {edges.map((e, i) => (
        <motion.path
          key={e.key}
          d={e.d}
          fill="none"
          stroke={e.closed ? "var(--color-verified)" : "var(--color-ink-4)"}
          strokeWidth={e.closed ? 2 : 1.5}
          strokeDasharray={e.closed ? undefined : "4 5"}
          strokeLinecap="round"
          initial={reduced ? false : { pathLength: 0, opacity: 0.2 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: Math.min(i * 0.05, 0.45), ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
    </svg>
  );
}
