"use client";
import * as React from "react";
import { SpringNum } from "./draw";

/* ─── ROUND 9V · V-F3 · THE MEETING — Pantara Life's signature ────────────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. This tab's whole sentence is on its own
   door: *"The Market matches a brief to whoever can fill it. This matches two
   people to each other — **what you are looking for against what somebody else
   is offering**."* That is a picture of two columns and the lines between them,
   and the page drew five identical cards in a row.

   Your wants on the left, in your own card's order. The mirror of each on the
   right, with the count of people actually offering it. A line where the two
   meet — and **the line is drawn only where the record says somebody is there**.
   A want nobody answers has no line, and says so, which is the honest half of a
   matching product and the half a marketing page always leaves out.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION: somebody writing
   the other side of your want onto their own card. Every count here is
   `intentSupply()` — people offering the mirror, right now. Write a new want
   and a row appears with however many people answer it, including none.

   MOTION SOURCE · the counts are Motion+'s `AnimateNumber` through this
   product's `SpringNum`, motion://docs/react/react-animate-number, so supply
   moving is a figure travelling rather than a number swapped.

   ⛔ NO LINE DRAWS ITSELF IN. A matching page that animates its connections on
   arrival is a matching page performing a search it has not done — the matches
   are counted before the frame is drawn, and every line is at full length in
   the served HTML.                                                             */

export function TheMeeting({ rows, unanswered }: {
  /* ⛔ BOTH DIRECTIONS, AND THE FIRST VERSION HAD ONE. This member's card
     carries a single want, so a wants-only object was ONE ROW — a table with a
     heading and a line in it, presented as the tab's signature. The sentence it
     illustrates is "two people to each other", which is symmetric: what you are
     looking for AND what you are offering, each against who is on the other
     side. A one-sided drawing of a two-sided claim is the claim half-made. */
  rows: { id: string; dir: "want" | "offer"; want: string; offer: string; hue: string; supply: number }[];
  /** how many of your wants nobody is offering. Said, never hidden. */
  unanswered: number;
}) {
  if (!rows.length) {
    return (
      <span className="tm-none">
        Your life card has no wants on it yet. Write one and this draws who is offering the other side of it —
        including, honestly, nobody.
      </span>
    );
  }

  return (
    <div className="tm">
      {rows.map((r, i) => (
        <React.Fragment key={r.id}>
        {(i === 0 || rows[i - 1].dir !== r.dir) && (
          <div className="tm-head eyebrow" data-dir={r.dir}>
            <span>{r.dir === "want" ? "What you are looking for" : "What you are offering"}</span>
            <span>{r.dir === "want" ? "Who is offering it" : "Who is looking for it"}</span>
          </div>
        )}
        <div className="tm-row" data-met={r.supply > 0 ? "true" : undefined}
          style={{ ["--tm-hue" as string]: r.hue }}>
          <span className="tm-want">{r.want}</span>
          <span className="tm-link" aria-hidden />
          <span className="tm-offer">
            {r.supply > 0 ? (
              <>
                <SpringNum value={r.supply} size={14} weight={800} />
                <i>{r.supply === 1 ? "person" : "people"} — {r.offer.toLowerCase()}</i>
              </>
            ) : (
              <i className="tm-nobody">{r.dir === "want" ? "nobody is offering this yet" : "nobody is looking for this yet"}</i>
            )}
          </span>
        </div>
        </React.Fragment>
      ))}

      {unanswered > 0 && (
        <span className="tm-foot">
          <b>{unanswered}</b> of what you are looking for has nobody on the other side of it today. That is the
          reading, not a gap in it.
        </span>
      )}
    </div>
  );
}
