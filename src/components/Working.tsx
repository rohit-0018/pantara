"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { DOMAIN_HUE } from "@/lib/palette";
import type { Step } from "@/lib/working";

/* THE WORKING — the Analyst's steps, drawn as a trail.

   ⛔ This replaces the monolith, and the founder was right about it: that form
   was decoration invented at this desk. It drifted, it glowed, it meant nothing,
   and it read as generated because it was.

   Reference, opened: Meta AI (refero screen 1064b2fc). Beside its answer it runs
   a STEPS trail — a vertical rail of dots joined by a hairline, each step a
   title, one plain line, and a row of SOURCE CHIPS carrying the evidence. Taken
   whole: rail, dot, title, line, chips. Only the evidence changes, and it
   changes for the better — a chip here is a brick code, a settled price, a type
   or a member, every one of them a row somebody can open.
   Krea (style 3a63b3fa) sets the treatment: near-black, luminous white type,
   very subtle grey separations, and NO bloom. The old glow is gone with it.

   ⛔ AT REST IT IS FINISHED. Every dot is filled, the accent rail is fully
   drawn, every chip is at its final colour and position. The animation is a
   REPLAY: it departs from the finished state and returns to it. Nothing here
   waits for an observer to become legible.

   The motion is the like's, because he named the like as the standard — a ring
   thrown outward from 0.6 to 2.4 while it fades, and the object kicking
   1 → 1.34 → 1 underneath it. */

const EASE = [0.16, 1, 0.3, 1] as const;
const BEAT = 220;

/* ⛔ ROUND 40 · N1 · NO STEPS, NO PANEL.
   *`working()` builds its five steps out of `ANALYST_OPENING`'s drafts — the
   consultation a member never had — so on a fresh account the ask box carried
   "THE WORKING · Read the objective · One sentence resolved to 6 fields",
   naming domains, prices and a seeded member, under a heading that reads as a
   description of what is happening to THEIR question.*
   ⛑ **The Analyst passes `[]` until something is asked**, and this returns
   nothing rather than an empty frame — *the opened references leave the space
   alone rather than drawing a placeholder in it.* */
export function Working({ steps, runKey = 0, rows }: { steps: Step[]; runKey?: number; rows: number }) {
  const reduced = useReducedMotion();
  const [run, setRun] = React.useState(0);
  const [live, setLive] = React.useState(false);

  /* one pass shortly after arrival, and another every time a question is asked */
  React.useEffect(() => {
    const t = setTimeout(() => { setRun((r) => r + 1); }, runKey === 0 ? 420 : 0);
    return () => clearTimeout(t);
  }, [runKey]);

  const span = steps.length * BEAT + 520;
  React.useEffect(() => {
    if (!run) return;
    setLive(true);
    const t = setTimeout(() => setLive(false), span);
    return () => clearTimeout(t);
  }, [run, span]);

  /* ⛔ AFTER EVERY HOOK, NEVER BEFORE ONE. *The first draft of this guard sat on
     the line above `useReducedMotion` — which skips four hooks on an empty list
     and is the "rendered fewer hooks than expected" crash the moment `steps`
     goes from empty to full, which is exactly what asking a question does.* */
  if (!steps.length) return null;

  return (
    <div style={{ display: "grid", gap: 14, alignContent: "start" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--color-oink-3)" }}>
          The working
        </span>
        <span aria-hidden style={{ flex: 1, height: 1, background: "rgba(255,255,255,.12)" }} />
        <span className="fig" style={{ fontSize: 11.5, color: live ? "var(--color-brand)" : "var(--color-oink-3)", transition: "color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)" }}>
          {live ? "reading" : `${rows} rows`}
        </span>
      </div>

      <div style={{ position: "relative", display: "grid", gap: 2 }}>
        {/* the rail, at rest fully drawn */}
        <span aria-hidden style={{ position: "absolute", left: 5, top: 10, bottom: 18, width: 1, background: "rgba(255,255,255,.18)" }} />
        <motion.span
          aria-hidden
          key={`rail-${run}`}
          initial={reduced || !run ? { scaleY: 1 } : { scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: span / 1000, ease: "linear" }}
          style={{
            position: "absolute", left: 5, top: 10, bottom: 18, width: 1,
            background: "var(--color-brand)", transformOrigin: "top",
          }}
        />

        {steps.map((s, i) => (
          <div key={s.id} style={{ display: "grid", gridTemplateColumns: "11px minmax(0,1fr)", gap: 14, paddingBottom: 15 }}>
            {/* the dot: filled at rest, kicked and ringed on a run */}
            <span style={{ position: "relative", display: "grid", placeItems: "center", height: 20, marginTop: 1 }}>
              <AnimatePresence>
                {live && !reduced && (
                  <motion.span
                    key={`ring-${run}-${s.id}`} aria-hidden
                    initial={{ opacity: 0.55, scale: 0.6 }}
                    animate={{ opacity: 0, scale: 2.4 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, ease: EASE, delay: (i * BEAT) / 1000 }}
                    style={{ gridArea: "1 / 1", width: 11, height: 11, borderRadius: 4, border: "2px solid var(--color-brand)" }}
                  />
                )}
              </AnimatePresence>
              <motion.span
                key={`dot-${run}-${s.id}`} aria-hidden
                animate={reduced || !live ? { scale: 1 } : { scale: [1, 1.34, 1] }}
                transition={{ duration: 0.34, ease: EASE, delay: (i * BEAT) / 1000 }}
                style={{ gridArea: "1 / 1", width: 11, height: 11, borderRadius: 4, background: "var(--color-brand)", display: "block" }}
              />
            </span>

            <div style={{ display: "grid", gap: 6, minWidth: 0 }}>
              <span style={{ fontSize: 13, fontWeight: 650, color: "var(--color-oink)", lineHeight: 1.3 }}>{s.title}</span>
              <span style={{ fontSize: 13, color: "var(--color-oink-3)", lineHeight: 1.5 }}>{s.line}</span>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {/* ⛔ ROUND 14 · S3 · THREE CHIPS PER STEP, NOT FOUR. Five
                    steps × four is twenty pill-shaped objects in a 480px
                    column, all above the fold, on the tab that measured the
                    LOWEST whitespace share in the product. Three is enough to
                    show that the step has evidence and what kind; the fourth
                    was the row that wrapped. Every chip still opens the row it
                    names, and the full set is on the surface each one points
                    at. */}
                {s.chips.slice(0, 3).map((c, k) => {
                  const tint = c.domain ? DOMAIN_HUE[c.domain as keyof typeof DOMAIN_HUE]?.solid : undefined;
                  const body = (
                    <motion.span
                      key={`chip-${run}-${s.id}-${c.text}`}
                      animate={reduced || !live ? { scale: 1 } : { scale: [1, 1.08, 1] }}
                      transition={{ duration: 0.3, ease: EASE, delay: (i * BEAT + 90 + k * 46) / 1000 }}
                      style={{
                        display: "inline-flex", alignItems: "center", gap: 6,
                        height: 24, padding: "0 9px", borderRadius: "var(--r-xs)",
                        background: "rgba(255,255,255,.07)", color: "var(--color-oink-2)",
                        fontSize: 11.5, fontWeight: 600, whiteSpace: "nowrap",
                        maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis",
                      }}>
                      {tint && <span aria-hidden style={{ width: 5, height: 5, borderRadius: 2, background: tint, flex: "0 0 auto" }} />}
                      <span className="fig" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{c.text}</span>
                    </motion.span>
                  );
                  return c.href
                    ? <Link key={`${s.id}-${c.text}`} href={c.href} className="chip-open">{body}</Link>
                    : <React.Fragment key={`${s.id}-${c.text}`}>{body}</React.Fragment>;
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      <span style={{ fontSize: 11.5, color: "var(--color-oink-3)", lineHeight: 1.5, paddingLeft: 25 }}>
        {/* ⛔ ROUND 14 · S3 · THE CHIPS ARE OBVIOUSLY LINKS AND THIS SAID SO
            IN THIRTEEN WORDS, above the fold, on the tab with the lowest
            whitespace share in the product. They look like links, they hover
            like links and they go where they say. */}
        Every chip opens the row it names.
      </span>
    </div>
  );
}
