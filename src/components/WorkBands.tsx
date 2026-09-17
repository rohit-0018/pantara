"use client";
import * as React from "react";
import { Chip } from "./prim";
import type { BrickState } from "@/lib/types";

/* ⛔ ROUND THREE R3-14, THE OUTER HALF · NOTHING AN ACT DID REACHED ANYTHING.
   Measured immediately after confirming "Declare done": the card's own
   StateMark, the band heading's count, the card count, the chip counts, £418k,
   £376k, the topbar's "27 open" and the rail badge — EVERY ONE unchanged.
   `Work 7` moved the card. This moves the counts beside it.

   ⛔ THE ARITHMETIC IS THE RENDERER'S, NOT A SECOND COPY OF IT. The bands are
   first-match-wins and their counts are taken from the same reduction the page
   draws with — that was R3-2, a chip claiming 27 over zero cards — so the
   predicates live in `lib/bands.ts` and both sides read them. A client
   component that re-implemented the tests would be R3-2 again, in a new place.

   ⛔ AND ONLY THE FIVE ACTS THAT REALLY MOVE A STATE MOVE A COUNT. Chasing
   somebody is not a state and extending a deadline is not a state; those write
   a row and leave every figure alone, which is true and worth a reader
   learning.

   ⛔ AT REST the served counts render unchanged with no JavaScript. This
   overlays what has happened in this session on top of them; it never gates
   them. */

import { BANDS, type BandId, type Side, bandCounts, type BandRow } from "@/lib/bands";

export function WorkBands({
  rows, side, band, qs, total,
}: {
  rows: BandRow[];
  side: Side;
  band?: BandId;
  /** the page's own query-string builder, resolved on the server */
  qs: { all: string; byBand: Record<BandId, string> };
  total: number;
}) {
  const [moved, setMoved] = React.useState<Record<string, BrickState>>({});

  React.useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ code: string; state: BrickState }>).detail;
      if (d?.code && d.state) setMoved((m) => ({ ...m, [d.code]: d.state }));
    };
    window.addEventListener("pantara:job", on);
    return () => window.removeEventListener("pantara:job", on);
  }, []);

  /* a job that leaves the side's own filter leaves the list, exactly as a
     reload would show it */
  const LEAVES = side === "held"
    ? ["settled", "returned", "expired", "open"]
    : ["settled"];
  const live = rows
    .map((r) => (moved[r.code] ? { ...r, state: moved[r.code] } : r))
    .filter((r) => !LEAVES.includes(r.state));

  const counts = bandCounts(live);
  const n = Object.keys(moved).length;

  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <Chip href={qs.all} active={!band} count={live.length}>Everything</Chip>
      {BANDS.map((x) => (
        <Chip key={x.id} href={qs.byBand[x.id]} active={band === x.id} count={counts[x.id]}
          hue={{ solid: x.hue, room: "var(--color-sunk)", deep: "var(--color-ink-2)" }}>{x.label(side)}</Chip>
      ))}
      {n > 0 && (
        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.35 }}>
          {n === 1 ? "One job" : `${n} jobs`} moved since you opened this page
          {live.length !== total && <> · <span className="fig">{Math.abs(total - live.length)}</span> left the list</>}
        </span>
      )}
    </div>
  );
}
