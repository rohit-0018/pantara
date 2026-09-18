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
        Nobody has accepted a delivery from this record yet, so there is no shape to show. One acceptance
        draws the first bar.
      </span>
    );
  }
  const top = data.runs[0];
  const pct = Math.round(data.topShare * 100);
  const broad = data.runs.length >= 8 && pct <= 25;

  return (
    <div className="cs">
      <div className="cs-bars" role="img"
        aria-label={`${data.total} acceptances across ${data.runs.length} people; the largest is ${top.n}`}>
        {data.runs.map((r) => (
          <span key={r.handle} className="cs-bar" title={`${names[r.handle] ?? r.handle} · ${r.n}`}
            style={{ height: `${(r.n / top.n) * 100}%` }} />
        ))}
      </div>
      <span className="cs-say">
        <SpringNum value={data.total} size={13} weight={750} /> acceptances across{" "}
        <SpringNum value={data.runs.length} size={13} weight={750} /> people.{" "}
        {broad
          ? <>The largest single relationship is <b>{top.n}</b> of them — <b>{pct}%</b>. This is a record built across a market, not inside one client.</>
          : <>The largest single relationship is <b>{top.n}</b> of them — <b>{pct}%</b>. This is a record built inside a few long engagements, which is a different thing from a thin one.</>}
      </span>
      {top && (
        <span className="cs-top">
          Most often: <Link href={`/record/${top.handle}`}>{names[top.handle] ?? top.handle}</Link>
        </span>
      )}
    </div>
  );
}
