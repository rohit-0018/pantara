"use client";
import * as React from "react";
import Link from "next/link";
import { Ticker as MotionTicker } from "motion-plus/react";
import { Micro, Fig, Money } from "./prim";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { date } from "@/lib/fmt";

/* §M5 · MOTION SOURCE · Motion+'s `Ticker`
   (motion://docs/react/react-ticker, demonstrated at
   https://examples.motion.dev/react/ticker-y-axis).

   This was a hand-rolled CSS translate marquee: a doubled array, a 64s linear
   keyframe, and `animation-play-state: paused` on hover. It worked and it was
   wrong in four ways the real component fixes for free —

     · it cloned the entire row list ONCE whether or not the viewport needed
       two copies, so a thirty-item tape rendered sixty links. `Ticker` clones
       the minimum number of items required to fill the container.
     · it trapped the keyboard: every cloned link was focusable and tabbing
       through walked the same prices twice while they slid away underneath.
       `Ticker` stops the animation when an item inside it takes focus and traps
       focus to the originals, so the tape can be read with a keyboard at all.
     · `hoverFactor` slows the tape rather than freezing it dead, which is what
       a person reaching for a moving row actually wants.
     · reduced motion was handled by a media query I had to remember to write.
       `Ticker` respects it without being told.

   ⛔ WHAT IS NOT TAKEN: any of its appearance. The dark ground, the radius, the
   pill, the three faces and the rule that no colour is spent on up and down are
   Pantara's and unchanged. */

/* The price ticker sits on the inverted block — surface level 3, the reference's
   own instrument surface, used in its own role. Direction is a glyph and a sign.
   No colour is spent on up and down, because colour on this product means one
   thing: both parties ticked the work. */

export function Ticker({ rows }: { rows: { domain: string; gbp: number; prev: number; n: number; nPrev: number; at: number }[] }) {
  const items = rows.map((r, i) => {
          const delta = r.prev ? (r.gbp - r.prev) / r.prev : 0;
          const up = delta >= 0;
          return (
            <Link key={`${r.domain}-${i}`} href={`/consensus/prices`}>
              <span style={{ display: "inline-flex", alignItems: "baseline", gap: 8, padding: "0 20px", height: 44, lineHeight: "44px" }}>
                <span className="fig" style={{ fontSize: 10, fontWeight: 700, padding: "3px 7px", borderRadius: "var(--r-xs)", background: "rgba(255,255,255,.13)", color: "var(--color-oink)" }}>{r.domain}</span>
                <span className="fig" style={{ fontSize: 13, fontWeight: 600, color: "var(--color-oink)" }}>
                  £{r.gbp >= 1000 ? `${(r.gbp / 1000).toFixed(1)}k` : r.gbp}
                </span>
                {/* ⛔ ROUND THREE W11 · THIS LINE SPENT CONFIRM GREEN ON A
                    DIRECTION, thirteen lines under a comment in this same file
                    declaring that no colour is spent on up and down because
                    colour here means one thing: both parties ticked the work.
                    The glyph and the sign carry the direction, as the comment
                    always said they did. */}
                <span className="fig" style={{ fontSize: 10.5, color: "var(--color-oink-2)" }}>
                  {up ? "▲" : "▼"}{Math.abs(delta * 100).toFixed(1)}%
                </span>
                <span className="fig" style={{ fontSize: 9.5, color: "var(--color-oink-3)" }}>
                  90d median · n={r.n}
                </span>
              </span>
            </Link>
          );
  });
  return (
    <div style={{
      background: "var(--color-brand-deep)", borderRadius: "var(--r-card)",
      overflow: "hidden", position: "relative", height: 44,
    }}>
      <MotionTicker items={items} velocity={26} hoverFactor={0.15} gap={0} fade={36}
        style={{ height: "100%", alignItems: "center" }} />
    </div>
  );
}
