"use client";
import * as React from "react";
import Link from "next/link";
import { Micro, Fig, Money } from "./prim";
import { JURISDICTION_NAME } from "@/lib/taxonomy";

/* Consensus objective 3: unclaimed work across the jurisdictions each brick's
   code implies, and every shape opens onto the work it represents.

   Decision: a grid cartogram rather than a Mercator choropleth. On a geographic
   projection the largest unclaimed figure in this record (Singapore) is four
   pixels and Russia — which holds nothing — is the loudest shape on the screen.
   Equal tiles make the quantity comparable, which is the only thing this drawing
   is for. Tiles are placed on a rough geographic grid so the continents still read. */

const GRID: Record<string, [number, number]> = {
  CA: [1, 1], US: [1, 2], GB: [4, 1], EE: [6, 1], JP: [10, 1], KR: [9, 2],
  PT: [3, 2], FR: [4, 2], NL: [4, 0], DE: [5, 2], CH: [5, 3], IN: [8, 3],
  AE: [7, 3], NG: [4, 4], ZA: [5, 5], BR: [2, 4], AR: [2, 5], KY: [1, 3],
  SG: [9, 4], AU: [10, 5],
};
const COLS = 12, ROWS = 6;

export function Cartogram({
  rows, onOpen,
}: {
  rows: { iso: string; name: string; open: number; gbp: number; domains: string[] }[];
  onOpen?: (iso: string) => void;
}) {
  const [sel, setSel] = React.useState<string | null>(null);
  const max = Math.max(...rows.map((r) => r.open), 1);
  const byIso = Object.fromEntries(rows.map((r) => [r.iso, r]));
  const present = new Set(rows.map((r) => r.iso));
  const missing = Object.keys(JURISDICTION_NAME).filter((k) => !present.has(k));
  const cur = sel ? byIso[sel] : null;

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <figure style={{ margin: 0, display: "grid", gap: 10 }} data-draws="unclaimed bricks per jurisdiction, one equal tile per jurisdiction">
        <div className="carto" style={{ display: "grid", gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)`, gap: 4, aspectRatio: `${COLS} / ${ROWS}`, maxWidth: 620 }}>
          {Object.entries(GRID).map(([iso, [c, r]]) => {
            const row = byIso[iso];
            const v = row?.open ?? 0;
            const t = v / max;
            const active = sel === iso;
            return (
              <button type="button"
                key={iso}
                onClick={() => setSel(active ? null : iso)}
                title={`${JURISDICTION_NAME[iso]} · ${v} unclaimed`}
                style={{
                  gridColumn: c + 1, gridRow: r + 1,
                  background: v === 0 ? "rgba(255,255,255,.05)" : `rgba(246,246,247,${0.12 + t * 0.84})`,
                  borderRadius: "var(--r-xs)", outline: active ? "2px solid var(--color-brand)" : "none", outlineOffset: -1,
                  display: "grid", placeItems: "center", minHeight: 26,
                  transition: "background-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap), border-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
                }}
              >
                <span className="fig" style={{
                  fontSize: 9.5, fontWeight: 600,
                  color: v === 0 ? "var(--color-oink-3)" : t > 0.45 ? "var(--color-block)" : "var(--color-oink)",
                }}>{iso}</span>
              </button>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Micro as="span" style={{ color: "var(--color-oink-3)" }}>0</Micro>
          <span style={{ display: "flex", height: 5, width: 120 }}>
            {[0.1, 0.3, 0.5, 0.7, 0.9].map((t) => (
              <span key={t} style={{ flex: 1, background: `rgba(246,246,247,${t})`, borderRadius: 2 }} />
            ))}
          </span>
          <Micro as="span" style={{ color: "var(--color-oink-3)" }}>{max} unclaimed</Micro>
        </div>
        <figcaption>
          <Micro data-declares="unclaimed bricks per jurisdiction" style={{ color: "var(--color-oink-3)", fontSize: 9.5 }}>
            draws · unclaimed bricks per jurisdiction, from the jurisdiction each brick's code implies
          </Micro>
        </figcaption>
        <style>{`
          /* Under 560 the geographic grid collapses to a tappable wrap. The
             placement is only worth keeping while the cells are big enough
             to read as a map. */
          @media (max-width: 560px) {
            .carto { display: flex !important; flex-wrap: wrap; gap: 6px; aspect-ratio: auto !important; }
            .carto > button { grid-column: auto !important; grid-row: auto !important; width: 46px; height: 40px; }
          }
        `}</style>
      </figure>

      {cur ? (
        <div style={{ borderRadius: "var(--r-sm)", background: "rgba(255,255,255,.07)", padding: "14px 16px", display: "grid", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
            <span style={{ fontSize: 14, fontWeight: 520, color: "var(--color-oink)" }}>{cur.name}</span>
            <span style={{ display: "flex", gap: 14 }}>
              <span><Fig value={cur.open} size={15} weight={560} /><Micro style={{ color: "var(--color-oink-3)" }}>unclaimed</Micro></span>
              <span style={{ color: "var(--color-oink)" }}><Fig value={`£${(cur.gbp / 1000).toFixed(0)}k`} size={15} weight={560} /><Micro style={{ color: "var(--color-oink-3)" }}>committed</Micro></span>
            </span>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {cur.domains.map((d) => (
              <Link key={d} href={`/market?j=${cur.iso}&d=${d}`}>
                <span className="micro" style={{ padding: "2px 6px", borderRadius: "var(--r-pill)", background: "rgba(255,255,255,.12)", color: "var(--color-oink-2)" }}>{d}</span>
              </Link>
            ))}
          </div>
          <Link href={`/market?j=${cur.iso}`}>
            <Micro style={{ color: "var(--color-oink)", textDecoration: "underline", textUnderlineOffset: 3 }}>
              Open the {cur.open} unclaimed bricks →
            </Micro>
          </Link>
        </div>
      ) : (
        <Micro style={{ color: "var(--color-oink-3)" }}>
          Every tile opens onto the work it represents. {missing.length} further jurisdictions are drawn empty because
          the record holds no unclaimed brick there — which is a fact about the record, not about those places.
        </Micro>
      )}
    </div>
  );
}
