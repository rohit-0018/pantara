"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Ticker as MotionTicker } from "motion-plus/react";

/* MOTION SOURCE · arrival into a list that is already full.
   AnimatePresence in `popLayout`, so a row leaving does not push the rows below
   it around while it goes. The enter/exit pair is Motion's exit-animation
   pattern, motion://examples/react/exit-animation (MotionScore S). ⛔ AT REST every row is present and
   readable in the served markup — the travel is added to an arrival, never used
   to gate one. */

/* G4 · THE TAPE — settled prices moving across the Market as they land.
   Research: OpenSea and Rarible run a live strip of what just sold with the
   asset, the price and the move, paused on hover so a row can be read; Uniswap
   Cup keeps the strip to one line and lets the newest arrival ENTER rather than
   simply scroll past, which is what makes it feel live rather than looped.

   So the tape does both: the strip runs, and every few seconds the newest
   settlement ARRIVES at its head — it slides in, the strip shifts, and the
   arrival is marked for a moment. Every row is a real settlement and opens onto
   the job it settled. */

export type TapeRow = {
  code: string; domain: string; label: string; price: string;
  delta: number | null; who: string; hue: string;
};

export function Tape({ rows, live }: { rows: TapeRow[]; live: TapeRow[] }) {
  const reduced = useReducedMotion();
  const [head, setHead] = React.useState<TapeRow[]>([]);
  const k = React.useRef(0);

  /* An arrival every eight seconds, from the real settlements this surface
     already holds. Nothing is invented; the order is the record's. */
  React.useEffect(() => {
    if (reduced || live.length === 0) return;
    const t = setInterval(() => {
      k.current = (k.current + 1) % live.length;
      setHead((h) => [live[k.current], ...h].slice(0, 3));
    }, 8000);
    return () => clearInterval(t);
  }, [reduced, live]);

  /* §M6 · the strip is Motion+'s `Ticker` (motion://docs/react/react-ticker),
     for the reasons written in `Ticker.tsx`: it clones only what the container
     needs instead of doubling the list, it stops and traps focus when a row
     inside it is tabbed to, it slows rather than freezing when reached for, and
     it respects reduced motion without a media query. The ARRIVAL at its head —
     a settlement sliding in under AnimatePresence — is unchanged and is sourced
     at the top of this file. */

  return (
    <div style={{
      background: "var(--color-brand-deep)", borderRadius: "var(--r-card)",
      overflow: "hidden", position: "relative", height: 46, display: "flex", alignItems: "center",
    }}>
      <span style={{
        flex: "0 0 auto", height: "100%", display: "inline-flex", alignItems: "center", gap: 8,
        padding: "0 14px", background: "rgba(255,255,255,.07)", zIndex: 2,
      }}>
        <span className="tape-pulse" style={{ width: 6, height: 6, borderRadius: 99, background: "var(--color-verified)" }} />
        <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".13em", textTransform: "uppercase", color: "var(--color-oink-2)" }}>Settled</span>
      </span>

      {/* the arrivals: the newest settlement enters at the head */}
      <AnimatePresence mode="popLayout" initial={false}>
        {head.map((r) => (
          <motion.span key={`${r.code}-${r.price}-${head.indexOf(r)}`} layout
            initial={reduced ? false : { opacity: 0, x: -28, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, x: 20 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            style={{ flex: "0 0 auto", zIndex: 1 }}
          >
            <Row r={r} fresh />
          </motion.span>
        ))}
      </AnimatePresence>

      <div style={{ overflow: "hidden", flex: 1, minWidth: 0 }}>
        <MotionTicker velocity={22} hoverFactor={0.15} gap={0} fade={28}
          style={{ alignItems: "center" }}
          items={rows.map((r, i) => <Row key={`${r.code}-${i}`} r={r} />)} />
      </div>

      <style>{`
        .tape-pulse { animation: tape-pulse 2.2s ease-in-out infinite; }
        @keyframes tape-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .3; } }
        @media (prefers-reduced-motion: reduce) {
          .tape-strip, .tape-pulse { animation: none; }
        }
      `}</style>
    </div>
  );
}

function Row({ r, fresh }: { r: TapeRow; fresh?: boolean }) {
  return (
    <Link href={`/brick/${r.code}`}>
      <span style={{
        display: "inline-flex", alignItems: "baseline", gap: 9, padding: "0 18px", height: 46, lineHeight: "46px",
        background: fresh ? "rgba(255,255,255,.09)" : undefined,
      }}>
        <span className="fig" style={{ fontSize: 10, fontWeight: 700, padding: "3px 7px", borderRadius: 6, background: r.hue, color: "#fff" }}>{r.domain}</span>
        <span className="fig" style={{ fontSize: 13.5, fontWeight: 700, color: "var(--color-oink)" }}>{r.price}</span>
        {r.delta !== null && (
          <span className="fig" style={{ fontSize: 10.5, color: r.delta >= 0 ? "var(--color-verified)" : "var(--color-brand)" }}>
            {r.delta >= 0 ? "▲" : "▼"}{Math.abs(r.delta * 100).toFixed(1)}%
          </span>
        )}
        <span style={{ fontSize: 11, color: "var(--color-oink-3)", maxWidth: 190, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</span>
        <span className="fig" style={{ fontSize: 9.5, color: "var(--color-oink-3)" }}>{r.code}</span>
      </span>
    </Link>
  );
}
