"use client";
import * as React from "react";
import Link from "next/link";
import { Micro, Fig, Money } from "./prim";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { date } from "@/lib/fmt";

/* MOTION SOURCE · the settled-price tape.
   SOURCE: hand-rolled CSS translate marquee, and it is the wrong one. Motion+
   ships `Ticker` (motion://docs/react/react-ticker), a 2.1kb component that
   clones only the items it needs, halts on keyboard focus, adapts to RTL and
   respects reduced motion without being told — every one of which this
   hand-rolled loop does by hand or not at all. Named here so it is findable;
   replaced in BRIEF-8 M4. */

/* The price ticker sits on the inverted block — surface level 3, the reference's
   own instrument surface, used in its own role. Direction is a glyph and a sign.
   No colour is spent on up and down, because colour on this product means one
   thing: both parties ticked the work. */

export function Ticker({ rows }: { rows: { domain: string; gbp: number; prev: number; brick: string; at: number }[] }) {
  const strip = [...rows, ...rows];
  return (
    <div style={{
      background: "var(--color-brand-deep)", borderRadius: "var(--r-card)",
      overflow: "hidden", position: "relative", height: 44,
    }}>
      <div className="tick-strip" style={{ display: "flex", alignItems: "center", height: "100%", width: "max-content" }}>
        {strip.map((r, i) => {
          const delta = r.prev ? (r.gbp - r.prev) / r.prev : 0;
          const up = delta >= 0;
          return (
            <Link key={`${r.brick}-${i}`} href={`/brick/${r.brick}`}>
              <span style={{ display: "inline-flex", alignItems: "baseline", gap: 8, padding: "0 20px", height: 44, lineHeight: "44px" }}>
                <span className="fig" style={{ fontSize: 10, fontWeight: 700, padding: "3px 7px", borderRadius: 6, background: "rgba(255,255,255,.13)", color: "var(--color-oink)" }}>{r.domain}</span>
                <span className="fig" style={{ fontSize: 13, fontWeight: 600, color: "var(--color-oink)" }}>
                  £{r.gbp >= 1000 ? `${(r.gbp / 1000).toFixed(1)}k` : r.gbp}
                </span>
                <span className="fig" style={{ fontSize: 10.5, color: up ? "var(--color-verified)" : "var(--color-brand)" }}>
                  {up ? "▲" : "▼"}{Math.abs(delta * 100).toFixed(1)}%
                </span>
                <span className="fig" style={{ fontSize: 9.5, color: "var(--color-oink-3)" }}>{r.brick}</span>
              </span>
            </Link>
          );
        })}
      </div>
      <style>{`
        .tick-strip { animation: tick 64s linear infinite; }
        .tick-strip:hover { animation-play-state: paused; }
        @keyframes tick { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @media (prefers-reduced-motion: reduce) { .tick-strip { animation: none; } }
      `}</style>
    </div>
  );
}
