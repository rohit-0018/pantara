"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import type { Credits } from "@/lib/credits";

/* §X1 · WHAT YOU HAVE LEFT, BOTTOM LEFT, ON EVERY SCREEN.

   Reference, image opened: ElevenLabs (refero screen 65aeb0f6). Its credit
   readout is a quarter-filled ring glyph, the number, and the word — sitting
   quietly beside the primary action rather than shouting from a billing page,
   with a hatched Upgrade pill in the sidebar foot when it matters. That
   restraint is the point: a balance somebody sees forty times a day must not
   behave like an alert until it is one.

   So: a real ring rather than a glyph, drawn from the actual proportion left,
   in the Analyst's iris and the Clerk's steel — the two things that spend it —
   so the ring is also the breakdown. Hovering opens what went where, because
   §X2's whole argument for one pool is that you can still see which half of it
   you used.

   ⛔ At rest it is finished: the ring is at its final angle in the served HTML.
   The only motion is the sweep on arrival and the panel on hover. */

const R = 13, C = 2 * Math.PI * R;

export function CreditMeter({ c }: { c: Credits }) {
  const reduced = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const used = c.spent / c.allowance;

  /* two arcs, one per spender, laid end to end around the same ring */
  let cursor = 0;
  const arcs = c.byMeter.filter((m) => m.spent > 0).map((m) => {
    const frac = m.spent / c.allowance;
    const a = { ...m, dash: frac * C, offset: -cursor * C };
    cursor += frac;
    return a;
  });

  return (
    <div
      style={{ position: "relative", width: "100%" }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <Link href="/premium#credits" className="cr" style={{
        display: "grid", justifyItems: "center", gap: 3,
        padding: "8px 4px 7px", borderRadius: "var(--r-sm)", width: "100%",
        background: c.low ? "var(--color-delivered-room)" : "transparent",
      }} title={`${c.left} of ${c.allowance} credits left this month`}>
        <span style={{ position: "relative", width: 34, height: 34, display: "grid", placeItems: "center" }}>
          <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden style={{ transform: "rotate(-90deg)" }}>
            <circle cx="16" cy="16" r={R} fill="none" stroke="var(--color-line)" strokeWidth="3.2" />
            {arcs.map((a) => (
              <motion.circle
                key={a.meter} cx="16" cy="16" r={R} fill="none" stroke={a.hue} strokeWidth="3.2" strokeLinecap="butt"
                strokeDasharray={`${a.dash} ${C}`} strokeDashoffset={a.offset}
                initial={reduced ? false : { strokeDasharray: `0 ${C}` }}
                animate={{ strokeDasharray: `${a.dash} ${C}` }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
              />
            ))}
          </svg>
          <span className="fig" style={{
            position: "absolute", fontSize: 10.5, fontWeight: 750, letterSpacing: "-0.05em",
            color: c.low ? "var(--color-delivered-deep)" : "var(--color-ink)",
          }}>{c.left}</span>
        </span>
        {/* ⛔ MEASURED 3.68:1 at 9.5px, on every screen in the product.
            ⛔ AND ROUND THREE · the LOW state used Amber solid, which is 1.91:1
            at 10px on the rail — so the one state this control exists to raise
            was the least readable thing it could say. It had never been seen,
            because the seeded member was never low; the moment the pool gained
            two more spenders it was low on 53 routes at once. Solid fills, deep
            writes, in the state that matters most. */}
        <span style={{ fontSize: 9.5, fontWeight: 600, color: c.low ? "var(--color-delivered-deep)" : "var(--color-ink-2)", lineHeight: 1, whiteSpace: "nowrap" }}>
          {c.low ? "low" : "credits"}
        </span>
      </Link>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: -8, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: "absolute", left: "calc(100% + 8px)", bottom: -6, zIndex: 60, width: 248,
              background: "var(--color-surface)", borderRadius: "var(--r-sm)", padding: 14,
              boxShadow: "0 20px 48px rgba(20,16,32,.18), 0 2px 8px rgba(20,16,32,.08)",
              display: "grid", gap: 11,
            }}
          >
            <span style={{ display: "grid", gap: 2 }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>One pool, two spenders</span>
              <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.4 }}>
                The Clerk and the Analyst draw on the same balance. Anything set to run on its own draws
                on it too.
              </span>
            </span>
            <span style={{ display: "grid", gap: 7 }}>
              {c.byMeter.map((m) => (
                <span key={m.meter} style={{ display: "grid", gap: 4 }}>
                  <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 12, fontWeight: 600 }}>
                      <span aria-hidden style={{ width: 8, height: 8, borderRadius: 2, background: m.hue }} />
                      {m.label}
                    </span>
                    <span className="fig" style={{ fontSize: 12, fontWeight: 700 }}>{m.spent}</span>
                  </span>
                  <span style={{ display: "block", height: 4, borderRadius: "var(--r-pill)", background: "var(--color-sunk)", overflow: "hidden" }}>
                    <span className="grow-x" style={{ display: "block", height: "100%", width: `${(m.spent / c.allowance) * 100}%`, background: m.hue, transformOrigin: "left center" }} />
                  </span>
                </span>
              ))}
            </span>
            <span style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 11.5, color: "var(--color-ink-3)", borderTop: "1px solid var(--color-line-2)", paddingTop: 9 }}>
              <span>{c.left} left of {c.allowance}</span>
              <span style={{ fontWeight: 650, color: "var(--color-ink)" }}>Top up →</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
