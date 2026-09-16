"use client";
import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Micro, Fig } from "./prim";
import type { Standing } from "@/lib/standing";

/* MOTION SOURCE · the disclosure collapse.
   An element mounts and unmounts under AnimatePresence, animating height and
   opacity in and out: Motion's exit-animation pattern, motion://examples/react/exit-animation (MotionScore S),
   with `initial`/`animate`/`exit` set as that example sets them. AT REST the
   closed state renders nothing and the open state renders its full height in
   the served markup; the animation is the transition between them and under
   `prefers-reduced-motion` it collapses to an instant swap. */

/* Authored interaction 2 — the denominator.
   No standing figure is ever shown alone. The number is a Beta posterior mean;
   hovering expands its 90% credible interval in place, so a thin record and a
   thick record cannot read alike. Bound to the real α and β, not decoration. */

export function StandingFigure({
  s, size = 16, inline,
}: { s: Standing; size?: number; inline?: boolean }) {
  const [open, setOpen] = React.useState(false);
  const reduced = useReducedMotion();

  if (s.delivered + s.failed === 0) {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
        <Micro style={{ color: "var(--color-ink-3)" }}>No record yet</Micro>
        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>0 accepted deliveries</span>
      </span>
    );
  }

  return (
    <span
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      tabIndex={0}
      style={{ display: inline ? "inline-flex" : "flex", alignItems: "center", gap: 10, cursor: "default", outline: "none" }}
      title="Beta posterior over the append-only event log. Hover for the credible interval."
    >
      <Fig value={s.score} size={size} weight={560} />
      <span style={{ display: "grid", gap: 3, minWidth: 96 }}>
        {/* the interval bar — always present, width is the evidence */}
        <span style={{ position: "relative", height: 4, background: "var(--color-line-2)", display: "block", width: 96 }}>
          <motion.span
            initial={false}
            animate={{ opacity: open ? 1 : 0.34 }}
            transition={{ duration: reduced ? 0 : 0.12, ease: [0, 0, 0.2, 1] }}
            style={{
              position: "absolute", left: `${s.lo}%`, width: `${Math.max(1, s.hi - s.lo)}%`,
              top: 0, bottom: 0, background: "var(--color-ink-3)", display: "block",
            }}
          />
          <span style={{ position: "absolute", left: `${s.score}%`, top: -2, bottom: -2, width: 2, background: "var(--color-ink)", display: "block" }} />
        </span>
        <AnimatePresence initial={false}>
          {open && (
            <motion.span
              initial={{ opacity: 0, y: reduced ? 0 : -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduced ? 0 : -3 }}
              transition={{ duration: reduced ? 0 : 0.12, ease: [0, 0, 0.2, 1] }}
              className="fig"
              style={{ fontSize: 10.5, color: "var(--color-ink-3)", whiteSpace: "nowrap", display: "block" }}
            >
              90% · {s.lo}–{s.hi} · α{s.alpha.toFixed(1)} β{s.beta.toFixed(1)}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <span style={{ display: "flex", gap: 10, alignItems: "baseline", whiteSpace: "nowrap" }}>
        <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>
          <span className="fig">{s.delivered}</span> delivered
        </span>
        <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>
          <span className="fig">{s.failed}</span> failed
        </span>
        <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>
          <span className="fig">{s.acceptedBy}</span> accepted their work
        </span>
      </span>
    </span>
  );
}

/** Compact form for dense rows: the figure, and its denominator beside it. */
export function StandingInline({ s }: { s: Standing }) {
  if (s.delivered + s.failed === 0)
    return <Micro style={{ color: "var(--color-ink-3)" }}>No record</Micro>;
  return (
    <span style={{ display: "inline-flex", alignItems: "baseline", gap: 5, whiteSpace: "nowrap" }}>
      <Fig value={s.score} size={12.5} weight={560} />
      <span className="fig" title={`${s.delivered} delivered, accepted by ${s.acceptedBy} different counterparties`}
        style={{ fontSize: 10.5, color: "var(--color-ink-3)" }}>
        {s.delivered} done
      </span>
    </span>
  );
}

export function Band({ s }: { s: Standing }) {
  const label = s.band === "proven" ? "Proven" : s.band === "established" ? "Established" : "New";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
      <Micro as="span" style={{ color: "var(--color-ink)" }}>{label}</Micro>
      <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{s.bandReason}</span>
    </span>
  );
}
