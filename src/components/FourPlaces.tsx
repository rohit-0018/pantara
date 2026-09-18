"use client";
import * as React from "react";
import Link from "next/link";
import { SpringNum } from "./draw";

/* ─── ROUND 9V · V-F3 · YOUR FOUR PLACES — the Race's signature ───────────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. The door says **"10th — you, on height"**
   and, beside it, *"Four shapes, not one table with four filters."* The tab's
   whole argument is that the four boards are four different questions — and the
   door answered only one of them about you. Where you stand on the other three
   was four clicks away, one board at a time, which is exactly the "one table
   with four filters" reading the headline refuses.

   Four axes, first at the left and last at the right, your marker on each. The
   claim becomes checkable in one glance: **the same person is 10th on one
   quantity and somewhere else entirely on the next**, and that spread is the
   only evidence the headline's claim has.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION: somebody else
   confirming a delivery. The page says it in its own words — *"Only the other
   party moves you"* — so every mark here moves when a counterparty ticks, and
   never when the member does anything at all. Unranked on a board and there is
   no mark, with the reason said rather than a mark at the far end.

   MOTION SOURCE · the place figures are Motion+'s `AnimateNumber` through this
   product's `SpringNum`, motion://docs/react/react-animate-number. ⛔ The axes
   and the marks do not animate in: a leaderboard that assembles itself is a
   leaderboard that is briefly wrong about where you stand, and this one is
   drawn at its true positions in the served HTML.                              */

export function FourPlaces({ rows, total }: {
  rows: { id: string; name: string; hue: string; place: number | null; of: number; top: string; href: string }[];
  total: number;
}) {
  const placed = rows.filter((r) => r.place !== null);
  const best = placed.length ? Math.min(...placed.map((r) => r.place!)) : null;
  const worst = placed.length ? Math.max(...placed.map((r) => r.place!)) : null;

  return (
    <div className="fp">
      <div className="fp-head">
        <span className="eyebrow" style={{ ["--eyebrow-ink" as string]: "var(--color-oink-3)" }}>Where you stand on all four</span>
        {best !== null && worst !== null && best !== worst && (
          <span className="fp-say">
            <b>{ord(best)}</b> on one quantity and <b>{ord(worst)}</b> on another — which is what
            &ldquo;four shapes, not one table&rdquo; means, measured.
          </span>
        )}
      </div>

      {rows.map((r) => (
        <Link key={r.id} href={r.href} className="fp-row" style={{ ["--fp-hue" as string]: r.hue }}>
          <span className="fp-name">{r.name}</span>

          <span className="fp-axis">
            {r.place !== null ? (
              <>
                <i className="fp-mark" style={{ left: `${pos(r.place, r.of)}%` }} />
                <i className="fp-ends fp-first">1st · {r.top}</i>
                {/* ⛔ `{r.of}th` was hardcoded and would print "61th" the day a
                    board reaches sixty-one. The suffix function is right here. */}
                <i className="fp-ends fp-last">{ord(r.of)}</i>
              </>
            ) : (
              <i className="fp-none">no confirmed delivery on this quantity yet</i>
            )}
          </span>

          <span className="fp-place">
            {r.place !== null
              ? <><SpringNum value={r.place} size={15} weight={800} /><i>{suffix(r.place)}</i></>
              : <i className="fp-dash">—</i>}
          </span>
        </Link>
      ))}

      <span className="fp-foot">
        Of <b>{total}</b> people with a place. Only the other party moves any of these.
      </span>
    </div>
  );
}

/* ⛔ 1st on a 60-long board is 0% and 60th is 100%, so a single-entry board
   would put its one member at both ends. Guarded, because a board of one is a
   real state in a market this size. */
function pos(place: number, of: number) {
  if (of <= 1) return 0;
  return Number((((place - 1) / (of - 1)) * 100).toFixed(2));
}
function suffix(n: number) {
  const t = n % 100;
  if (t >= 11 && t <= 13) return "th";
  return ["th", "st", "nd", "rd"][n % 10] ?? "th";
}
function ord(n: number) { return `${n}${suffix(n)}`; }
