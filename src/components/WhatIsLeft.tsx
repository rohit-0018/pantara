"use client";
import * as React from "react";
import { SpringNum } from "./draw";

/* ─── ROUND 9V · V-F3 · WHAT IS LEFT — the Brick's signature ──────────────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. This page is the object the whole product
   points at, and it held the answer to "what still has to happen before this
   pays" in **two separate places**: the criteria, a third of the way down under
   "What counts as done", and the five stages, further down again. A reader had
   to assemble the answer themselves from two lists that never appear on screen
   together.

   One object, at the door, in order: every criterion still open, then the
   holder's tick, then the issuer's tick, then the release. What is done is
   struck and what is next is named. **Measured on this job: 3 criteria unmet
   and 3 acts after them — six things left, and the page never said six.**

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION: each of those six
   things happening. Meet a criterion and a line strikes. Tick, and the next one
   becomes the next one. Nothing here is a projection — every row is a column
   the record already holds.

   MOTION SOURCE · the remaining count is Motion+'s `AnimateNumber` through this
   product's `SpringNum`, motion://docs/react/react-animate-number; a line being
   struck moves on the product's own `ui` token from `motion.theme.ts`. ⛔ The
   list does not assemble on arrival. A job's remaining work is the first thing
   a reader looks for, and a list that arrives in pieces is a list they have to
   wait to count.                                                               */

export function WhatIsLeft({ rows, closed }: {
  rows: { key: string; label: string; done: boolean; who?: string;
    /** ⛔ §M5 · what meeting this line releases, where the record binds money to
     *  it. Absent on the common case, which is a job paid on the whole thing. */
    pays?: string }[];
  /** true when nothing is left — the object says so rather than drawing an empty list */
  closed: boolean;
}) {
  const left = rows.filter((r) => !r.done).length;

  if (closed || left === 0) {
    return (
      <span className="wl-done">
        Nothing is left. Every criterion was met, both sides ticked, and the money moved — which is the
        only sequence in this product that ends a job.
      </span>
    );
  }

  return (
    <div className="wl">
      <span className="wl-head">
        <SpringNum value={left} size={15} weight={800} />
        <i>{left === 1 ? "thing left before this pays" : "things left before this pays"}</i>
      </span>
      <ol className="wl-list">
        {rows.map((r) => (
          <li key={r.key} className="wl-row" data-done={r.done ? "true" : undefined}>
            <span className="wl-mark" aria-hidden />
            <span className="wl-what">{r.label}</span>
            {r.pays && <span className="wl-pays">{r.pays}</span>}
            {r.who && <span className="wl-who">{r.who}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
