"use client";
import * as React from "react";
import Link from "next/link";
import { Ticker as MotionTicker } from "motion-plus/react";
import { useReducedMotion } from "motion/react";
import { wayTo } from "@/lib/way";

/* ⛔ THE STRIP — WHAT CLOSED, ALWAYS RUNNING.

   THE MEASUREMENT THAT PRODUCED IT. `document.getAnimations()` on the front
   door returned **0**, 1.4s after networkidle, at both widths. Every mechanism
   the page has fires once on mount or is bound to a scroll range, and 3,600px of
   it — 68% — carries no mechanism at all. That is the mechanical reading of
   "the front page looks sad and still": it is a poster with hyperlinks.

   So one thing on this page never stops, and a stranger can say why in a
   sentence: THE RECORD DOES NOT STOP. Each item is a real settled job. Its
   WIDTH is what it settled for and its COLOUR is its field, so the strip is a
   moving picture of where the money actually went — the same claim the run
   ledger makes on Pantara Flows, in the same twelve hues, which is what makes
   two very different surfaces read as one product.

   ⛔ MONEY IS DRAWN, NOT WRITTEN (`DESIGN.md`, Complaint 1) — the figure is
   there to read, but the thing you see first is the size of the bar.

   MOTION SOURCE · Motion+'s `Ticker` (motion://docs/react/react-ticker,
   demonstrated at https://examples.motion.dev/react/ticker-y-axis), already in
   this product in `Ticker.tsx` and `Tape.tsx`. Its four properties are the
   reason it is used rather than a CSS marquee, and they are quoted from
   `Ticker.tsx:12-27` because they were established there: it clones the minimum
   number of items needed to fill the container rather than doubling the list; it
   stops when an item inside takes focus and traps focus to the originals, so the
   strip can be read with a keyboard at all; `hoverFactor` SLOWS it rather than
   freezing it dead, which is what a person reaching for a moving row wants; and
   it respects reduced motion without being told.
   ⛔ NOT TAKEN: any of its appearance.

   ⛔ AT REST, AND THE REVERSAL, ARE THE SAME OBJECT. With no JavaScript the
   items render as a plain flex row of the same links — nothing is hidden behind
   the motion, because the motion only decides where they sit. That is also how
   you reverse it: swap `<MotionTicker>` for a `<div style={{display:"flex"}}>`.

   ⛔ THE CONDITION IT IS BOUND TO: there are settled jobs to show. Under six in
   the window the strip does not run and says so, which is the page's own refusal
   demonstrated rather than asserted. */

export interface SettledItem {
  code: string; domain: string; hue: string; deep: string; room: string;
  gbp: number; label: string; who: string; when: string;
}

export function SettledStrip({ items, total, signedIn }: { items: SettledItem[]; total: number; signedIn: boolean }) {
  const reduced = useReducedMotion();
  /* the widest bar is the biggest settlement; everything else is drawn against
     it, so the strip is a proportion and not a list of boxes the same size */
  const top = Math.max(1, ...items.map((i) => i.gbp));

  if (items.length < 6) {
    return (
      <p className="ws-strip-empty">
        Nothing has settled in the last day. The strip runs when the record moves, and it is not
        going to invent a row so that it can.
      </p>
    );
  }

  const rendered = items.map((it) => (
    <Link key={it.code} href={wayTo(`/brick/${it.code}`, signedIn)} className="ws-item" style={{
      ["--it-hue" as string]: it.hue,
      ["--it-deep" as string]: it.deep,
      ["--it-room" as string]: it.room,
      /* width IS the money: 96px at the smallest so a modest job is still a
         thing you can hit, up to 300px at the largest on the strip */
      width: 96 + Math.round((it.gbp / top) * 204),
    }}>
      <span className="ws-bar" />
      <span className="ws-meta">
        <b>{it.label}</b>
        <i>{it.who} · {it.when}</i>
      </span>
    </Link>
  ));

  return (
    <div className="ws-strip" aria-label={`${total} jobs settled on this record`}>
      {reduced
        ? <div style={{ display: "flex", gap: 8, overflowX: "auto" }} className="noscroll">{rendered}</div>
        : <MotionTicker velocity={26} hoverFactor={0.12} gap={8} fade={36}
            style={{ alignItems: "center" }} items={rendered} />}
    </div>
  );
}
