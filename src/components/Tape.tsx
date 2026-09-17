"use client";
import * as React from "react";
import { inkOn } from "@/lib/palette";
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

  /* ⛔ ROUND THREE §1 · THE TAPE ATE ITSELF, AND IT WAS THE MARKET'S ONLY LIVE
     OBJECT. `head` was pushed every 8,000ms, capped at three, and NEVER
     DRAINED — and each arrival rendered as a SIBLING of the ticker at
     `flex: 0 0 auto`, inside a 46px row whose ticker is `flex: 1, minWidth: 0`.
     Three arrivals are ~1,206px. The tape is 1,300px. Measured, the moving
     ticker's width over time:

       t       1440        390
       0s      1,201px     263px
       9s        794px     ⛔ 0px
       17s       379px       0px
       26s     ⛔  0px        0px

     ON A PHONE THE MARKET'S LIVE TAPE IS GONE NINE SECONDS AFTER THE PAGE
     LOADS, and on a laptop it survives twenty-six. The founder's words are "the
     front page looks sad and still"; this is a surface that is genuinely live
     for nine seconds and then permanently still, and nothing at rest reveals it.

     ⛔ AND THE FIX IS IN THE COMPONENT'S OWN SHIPPED CONTRACT, NOT IN MY TASTE.
     `node_modules/motion-plus/dist/react-entry.d.ts` — `TickerProps` takes
     `items: ReactNode[]` and the component clones only what the container needs.
     AN ARRIVAL BELONGS AT THE HEAD OF `items`, not beside the ticker. It cannot
     then compete with the thing it is arriving into, at any width.

     ⚑ WHAT IS TRADED, SAID PLAINLY: the arrival no longer springs in under
     `AnimatePresence`, because an item inside a ticker is positioned by the
     ticker. What is bought is a tape that is still moving after nine seconds.
     The newest settlement is still marked as new — `fresh` — so the arrival is
     visible, it is simply not a separate animation. */
  React.useEffect(() => {
    if (reduced || live.length === 0) return;
    const t = setInterval(() => {
      k.current = (k.current + 1) % live.length;
      setHead((h) => [live[k.current], ...h].slice(0, 8));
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
        <span className="tape-pulse" style={{ width: 6, height: 6, borderRadius: "var(--r-pill)", background: "var(--color-verified)" }} />
        <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".13em", textTransform: "uppercase", color: "var(--color-oink-2)" }}>Settled</span>
      </span>

      <div style={{ overflow: "hidden", flex: 1, minWidth: 0 }}>
        <MotionTicker velocity={22} hoverFactor={0.15} gap={0} fade={28}
          style={{ alignItems: "center" }}
          items={[
            ...head.map((r, i) => <Row key={`new-${r.code}-${i}`} r={r} fresh />),
            ...rows.map((r, i) => <Row key={`${r.code}-${i}`} r={r} />),
          ]} />
      </div>

      <style>{`
        @media (prefers-reduced-motion: reduce) {
          .tape-pulse { animation: none; }
        }
      `}</style>
    </div>
  );
}

function Row({ r, fresh }: { r: TapeRow; fresh?: boolean }) {
  return (
    /* ⛔ §13 · THE TAPE'S LINKS WERE 17-PIXEL TAP TARGETS. The `<Link>` rendered
       as an inline box taking its height from the line, while the 46px belonged
       to the span INSIDE it — so the thing a finger has to hit was a third of
       the thing a finger can see. The anchor is the target. */
    <Link href={`/brick/${r.code}`} style={{ display: "inline-flex", alignItems: "center", height: 46 }}>
      <span style={{
        display: "inline-flex", alignItems: "baseline", gap: 9, padding: "0 18px", height: 46, lineHeight: "46px",
        background: fresh ? "rgba(255,255,255,.09)" : undefined,
      }}>
        {/* ⛔ the field's two-letter code, white on the field's own solid:
            TK 2.15:1, DS 2.22, IT 2.36, CP 2.60, IN 2.95. The twelve hues are a
            ladder of lightnesses, so the ink is chosen for the ground by the
            same formula the lens checks it with. */}
        <span className="fig" style={{ fontSize: 10, fontWeight: 700, padding: "3px 7px", borderRadius: "var(--r-xs)", background: r.hue, color: inkOn(r.hue) }}>{r.domain}</span>
        <span className="fig" style={{ fontSize: 13.5, fontWeight: 700, color: "var(--color-oink)" }}>{r.price}</span>
        {r.delta !== null && (
          <span className="fig" style={{ fontSize: 10.5, color: r.delta >= 0 ? "var(--color-verified)" : "var(--color-brand)" }}>
            {r.delta >= 0 ? "▲" : "▼"}{Math.abs(r.delta * 100).toFixed(1)}%
          </span>
        )}
        {/* ⛔ §13 · AND 66 OF THIS TAB'S BELOW-AA STRINGS WERE IN THIS ROW.
            `--color-oink-3` on `--color-brand-deep` measures 4.14:1 for the
            label and 4.24:1 for the code — under the 4.5 floor at 11px and
            9.5px, on every row of a strip that repeats sixty-six of them. The
            dark-ground ink family has a second step for exactly this. */}
        <span style={{ fontSize: 11, color: "var(--color-oink-2)", maxWidth: 190, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</span>
        <span className="fig" style={{ fontSize: 10, color: "var(--color-oink-2)" }}>{r.code}</span>
      </span>
    </Link>
  );
}
