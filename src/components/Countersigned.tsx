"use client";
import * as React from "react";
import Link from "next/link";
import { SpringNum } from "./draw";
import type { Countersigned as Data } from "@/lib/standing";

/* ─── ROUND ELEVEN · N3 · R1 · THE COUNTERSIGNATURE INDEX ─────────────────────

   ⛔ THE RECORDED FAULT: *"one client twenty times reads identically to twenty
   clients once, and the second is the thing this market is for."* The page
   printed "32 deliveries accepted by 24 different counterparties" — two
   numbers a reader must divide in their head to learn the one fact that tells
   a market apart from a retainer.

   One bar per accepter, largest first. **Measured on this record: 30
   acceptances across 24 people, the largest relationship 3 of them — 10%.**
   A record concentrated in one client would be a single tall bar and nothing
   else, and the difference is visible before a word is read.

   ⛔ IT IS NOT A SCORE, AND THE COPY IS WHERE THAT IS ENFORCED. A record built
   on one long engagement is real and respectable; a freelancer with one client
   for three years must not be told by this product that they are worse than
   somebody with twenty strangers. The object says WHICH shape it is and the
   sentence says what that shape means — neither says which is better.

   MOTION SOURCE · the figures are Motion+'s `AnimateNumber` through
   `SpringNum`, motion://docs/react/react-animate-number. ⛔ The bars do not
   grow in: this is a distribution, and a distribution that assembles itself
   is briefly a different distribution. */
export function Countersigned({ data, names }: {
  data: Data;
  /** handle → display name, resolved on the server */
  names: Record<string, string>;
}) {
  if (!data.total) {
    return (
      <span className="cs-none">
        No accepted deliveries yet, so there is no shape to show. One acceptance
        draws the first bar.
      </span>
    );
  }
  const top = data.runs[0];
  const pct = Math.round(data.topShare * 100);

  return (
    <div className="cs">
      <div className="cs-bars" role="img"
        aria-label={`${data.total} acceptances across ${data.runs.length} people; the largest is ${top.n}`}>
        {data.runs.map((r) => (
          <span key={r.handle} className="cs-bar" title={`${names[r.handle] ?? r.handle} · ${r.n}`}
            style={{ height: `${(r.n / top.n) * 100}%` }} />
        ))}
      </div>
      {/* ⛔ ROUND 13 · F3 + VOICE.md §⑤② · BOTH BRANCHES CARRIED THE
          DEFINITIONAL NEGATION IN ITS INVERTED FORM — "a record built across a
          market, NOT inside one client" and "a record built inside a few long
          engagements, WHICH IS a different thing from a thin one". The gate
          only catches "X is not a Y, it is a Z"; this is the same move with the
          clauses swapped, and it survived. The two numbers in front of it were
          always doing the work: a percentage IS the sentence. */}
      {/* ⛔ ROUND 10 · §AO1 · "143 acceptances across 57 people" is the key
          line eighty pixels below this, which prints "143 work confirmed" and
          "58 people worked with" as two of its nine figures. What only THIS
          object knows is the concentration — how much of a record is one
          relationship — so that is all it says. */}
      <span className="cs-say">
        Biggest single relationship: <b>{top?.n ?? 0}</b> of <SpringNum value={data.total} size={13} weight={750} />, <b>{pct}%</b>.
      </span>
      {top && (
        <span className="cs-top">
          Most often: <Link href={`/record/${top.handle}`}>{names[top.handle] ?? top.handle}</Link>
        </span>
      )}
    </div>
  );
}
