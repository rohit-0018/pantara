"use client";
import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { money } from "@/lib/fmt";
import { Empty } from "./prim";
import { SURFACE_HUE } from "@/lib/palette";

/* §AC3 · MONEY WAS THREE IDENTICAL CARD GRIDS AND NOTHING MOVED.

   Which is the wrong shape for it. Money on this platform is not three lists —
   it is one quantity in four states, and the only interesting thing about it is
   what moves between them. So the surface opens on the movement.

   Reference: the Flows canvas this product already built from ManyChat, turned
   ninety degrees and fed real figures — the same ports-and-path grammar, because
   the two surfaces are describing the same kind of thing and should not invent
   two languages for it. A pool's width is its share of everything in play; the
   path between two pools carries what is actually waiting to move along it, and
   it draws itself once on arrival.

   ⛔ At rest every figure is its final value and every path is fully drawn. The
   arrival is a draw, not a reveal. */

/* settled is netted both ways, so it can be negative — and the first render of
   this map showed "£66.3k" beside "−2% of everything in play", because the
   figure was dropping the sign the percentage had kept. */
const mfig = (v: number) => { const m = money(v); return `${m.negative ? "−" : ""}£${m.figure}${m.unit}`; };

export interface Pool { k: string; label: string; v: number; why: string; hue: string; href: string }

export function MoneyMap({ pools, settled, settledWhy }: { pools: Pool[]; settled: number; settledWhy: string }) {
  const reduced = useReducedMotion();
  /* shares are of the magnitude in play, so a negative net does not make
     every other share meaningless */
  const total = Math.max(1, pools.reduce((t, p) => t + Math.abs(p.v), 0) + Math.abs(settled));
  /* ⛔ ROUND NINE · THE FOURTH CARD LEFT THE PAGE AND THE OTHER THREE DID NOT.
     Measured hrefs: `#owed`, `#owing`, `#held`, `/money/cascade`. Four
     identical cards, three anchoring down the page and one navigating away —
     and navigating to the cascade, when `/money/settled` exists and is the
     obvious destination. All four go to their own view now; the behaviour a
     control has must be readable from the control. */
  const all = [...pools, { k: "settled", label: "Settled", v: settled, why: settledWhy, hue: "var(--color-verified)", href: "/money/settled" }];

  /* ─── ⛔ ROUND 37 · N4 · A PICTURE OF NOTHING, PAINTED FOUR COLOURS ────────

   > # ⛔ **THREE £0 POOLS AND A £0 SETTLED BAND RENDERED AS FOUR EQUAL STRIPES.**
   > *The denominator is floored at 1 and each band at `0.06`, so with nothing
   > in play every share is the floor and the floors are identical — a member on
   > their first day was shown a chart of their money that was entirely
   > fabricated by two guards against division by zero.*

   ⛔ **HIS RULING IS THE SPECIFICATION:** *"if they sign on and they have some
   gaps becasue they ahve a fresh account that is normal."* **A fresh account
   LOOKING fresh is not a defect. Looking BROKEN is** — and four coloured
   stripes over £0 is not fresh, it is wrong.
   ⚑ *The floors stay for every other case: they exist so a real £40 pool beside
   a real £400,000 one is still visible, which is a different problem and a
   correct answer to it.* */
  const inPlay = pools.reduce((t, p) => t + Math.abs(p.v), 0) + Math.abs(settled);
  if (!inPlay) return (
    <div style={{ display: "grid", gap: 12 }}>
      <Empty title="No money is in play yet" hue={SURFACE_HUE.money}>
        Nothing is owed to you, owed by you, held, or settled. The moment a job
        of yours is taken or delivered, this is where the money sits and what it
        is waiting on.
      </Empty>
    </div>
  );

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {/* the band: one quantity, four states, each as wide as its share */}
      <div style={{ display: "flex", height: 54, borderRadius: "var(--r-sm)", overflow: "hidden", gap: 2 }}>
        {all.map((p, i) => (
          <motion.span
            key={p.k}
            initial={reduced ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1], delay: i * 0.08 }}
            style={{
              flex: `${Math.max(0.06, Math.abs(p.v) / total)} 1 0`, background: p.hue, transformOrigin: "left center",
              display: "grid", placeItems: "center", minWidth: 4,
            }}
            title={`${p.label} · ${mfig(p.v)}`}
          />
        ))}
      </div>

      {/* what each state is, and what it is waiting on */}
      <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fit, minmax(190px, 1fr))`, gap: 10 }}>
        {all.map((p, i) => (
          /* ⛔ ROUND 14 · S3 · THE PERCENTAGE LINE IS THE BAR, WRITTEN OUT.
             The band directly above these four is drawn so that "a pool's width
             is its share of everything in play" — this file's own second
             sentence — and then each card printed "20% of everything in play"
             underneath it. A caption that restates the drawing above it is the
             same fault the FieldBar had on `/market` an hour ago; there the
             answer was to compute it, here the answer is that it is already
             drawn. The figure survives on the pool's own page and in the
             `title`, so nothing is unreachable.
             ⛔ AND THE CARD LOSES ITS GROUND. Four tinted boxes under a
             four-band bar, each holding a label and a figure — the bar is the
             object, these are its legend. A rule in the pool's own colour, the
             treatment the index and every doorway took this round. */
          <Link key={p.k} href={p.href} className="mm-pool" title={`${Math.round((Math.abs(p.v) / total) * 100)}% of everything in play`}
            style={{
              display: "grid", gap: 6, padding: "4px 0 4px 13px", alignContent: "start",
              position: "relative", ["--mm-hue" as string]: p.hue,
            }}>
            <span style={{ fontSize: 13, fontWeight: 650 }}>{p.label}</span>
            <Rise value={p.v} delay={0.1 + i * 0.08} reduced={!!reduced} />
            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{p.why}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* the figure counts to its value once, and is its value in the served HTML */
function Rise({ value, delay, reduced }: { value: number; delay: number; reduced: boolean }) {
  const [n, setN] = React.useState(value);
  React.useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const t = setTimeout(() => {
      const t0 = performance.now(), dur = 700;
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / dur);
        setN(Math.round(value * (1 - Math.pow(1 - k, 3))));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, delay * 1000);
    return () => { clearTimeout(t); cancelAnimationFrame(raf); };
  }, [value, delay, reduced]);
  return (
    <span className="fig" data-figure={mfig(value)} style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-0.035em" }}>
      {mfig(n)}
    </span>
  );
}
