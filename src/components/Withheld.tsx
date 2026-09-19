"use client";
import * as React from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

/* ⛔ ROUND 14 · S2 · WHAT A LOCKED PAGE SHOULD LOOK LIKE.
   MOTION SOURCE · motion://ui/react/skeleton — its shimmer bone, a gradient
   swept from translateX(-100%) to translateX(100%) on an infinite linear tween
   behind an overflow clip, gated by `useInView` so it stops when it cannot be
   seen. Ported off shadcn's `--muted` onto the gate's own hue.

   Motion UI ships it as a LOADING state. It is used here as a WITHHELD state,
   which is the same drawing with a different truth behind it: the content
   exists, it has a shape, and you are not being shown it. `npm run measure`
   read /seo and /flows at `movedOnScroll 0, aliveAtRest 0` over a screen that
   was two thirds empty paper below the door — a paywall that shows nothing is
   asking to be trusted on the one point it is being paid for.

   ⚑ FIGURES AND SHAPE, NEVER CONTENT. The gate's rule already allows a count;
   a silhouette is the same promise kept in the other channel. No bone carries
   a string, so nothing is leaked and nothing has to be redacted. */

const SHAPES = {
  /* a table of markets: a head, then rows of a wide label and two figures */
  rows: [[38, 100], [12, 46], [12, 72], [12, 58], [12, 66], [12, 40]],
  /* a canvas of steps joined by a path: blocks of unequal width, wrapped */
  canvas: [[54, 34], [54, 22], [54, 30], [54, 26], [54, 38], [54, 20], [54, 28], [54, 32]],
} as const;

function Bone({ h, w, hue, i }: { h: number; w: number; hue: string; i: number }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(ref);
  const on = inView && !reduced;
  return (
    <span ref={ref} aria-hidden style={{
      position: "relative", overflow: "hidden", display: "block",
      height: h, width: `${w}%`, borderRadius: h > 24 ? "var(--r-sm)" : "var(--r-xs)",
      background: `color-mix(in srgb, ${hue} 17%, transparent)`,
    }}>
      <motion.span
        style={{
          position: "absolute", inset: 0, transform: "translateX(-100%)",
          backgroundImage: `linear-gradient(90deg, transparent 0%, color-mix(in srgb, ${hue} 30%, transparent) 50%, transparent 100%)`,
        }}
        animate={on ? { transform: ["translateX(-100%)", "translateX(100%)"] } : undefined}
        transition={on ? { type: "tween", duration: 2, ease: "linear", repeat: Infinity, delay: i * 0.18 } : undefined}
      />
    </span>
  );
}

export function Withheld({ shape, hue, note }: { shape: keyof typeof SHAPES; hue: string; note: string }) {
  const bones = SHAPES[shape];
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{
        display: shape === "canvas" ? "flex" : "grid", gap: 10,
        flexWrap: shape === "canvas" ? "wrap" : undefined,
      }}>
        {bones.map(([h, w], i) => <Bone key={i} h={h} w={w} hue={hue} i={i} />)}
      </div>
      <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>{note}</span>
    </div>
  );
}
