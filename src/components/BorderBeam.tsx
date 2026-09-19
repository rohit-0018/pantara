"use client";
import * as React from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

/* ⛔ THE BEAM · MOTION SOURCE · motion://ui/react/pricing-border-beam.
   A conic gradient rotating behind a ring mask, so a lit streak laps the
   border of whatever it wraps. Ported off shadcn tokens: the two colours are
   the caller's, the radius is the caller's, and it stops when it is out of
   view so a page never pays for a beam nobody can see.

   ⛔ ROUND 14 · WHERE IT IS ALLOWED TO BE. It lived on /premium's RECOMMENDED
   plan card, where the card already had a brand ground, a radial haze and a
   chip reading "Clears every cap you are against" — a fourth way of saying
   one thing. It is now on the panel that says YOU ARE OVER A LIMIT, which is
   the only condition on that tab that is true right now and the only one
   worth a light that never stops. One beam per surface, on the alarm. */

const RING_MASK = "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)";

function beamGradient(from: string, to: string, size: number) {
  const tailStart = Math.max(0, 360 - size);
  const mid = tailStart + (360 - tailStart) * 0.65;
  return `conic-gradient(from 0deg at 50% 50%, transparent 0deg, transparent ${tailStart}deg, ${to} ${mid.toFixed(1)}deg, ${from} 360deg)`;
}

export function BorderBeam({
  active, from, to, thickness = 2, duration = 6, radius = "var(--r-room)", children,
}: {
  active: boolean; from: string; to: string;
  thickness?: number; duration?: number; radius?: string; children: React.ReactNode;
}) {
  const track = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(track);
  const enabled = active && !reduced;

  return (
    <div style={{ position: "relative", height: "100%" }}>
      {children}
      <div ref={track} aria-hidden
        style={{
          position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none",
          borderRadius: radius, padding: thickness,
          WebkitMask: RING_MASK, WebkitMaskComposite: "xor",
          mask: RING_MASK, maskComposite: "exclude",
        }}>
        {enabled && (
          <motion.span
            style={{ position: "absolute", inset: "-75%", display: "block", background: beamGradient(from, to, 120) }}
            initial={{ transform: "rotate(0deg)" }}
            animate={{ transform: inView ? ["rotate(0deg)", "rotate(360deg)"] : "rotate(0deg)" }}
            transition={inView ? { duration, repeat: Infinity, ease: "linear" } : { duration: 0 }}
          />
        )}
      </div>
    </div>
  );
}
