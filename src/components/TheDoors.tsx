"use client";
import * as React from "react";
import Link from "next/link";
import { SpringNum } from "./draw";

/* ─── ROUND 9V · V-F3 · THE NINE DOORS — the Societies' signature ─────────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. The door says **"184 jobs that never
   reached the open market"** under a headline reading *"Rooms that decide who
   gets in"* — and that figure, which is the whole argument of the tab, was a
   bare number with nothing behind it. Where did the 184 go? Into nine rooms,
   and which of them you can see is the entire subject.

   Nine doors, one per room, each in that room's own colour. The ones you are
   inside stand open and carry the work behind them. The ones you are not
   outside are shut, and say how you get in — by invitation, by application, by
   a stated bar.

   ⛔ AND A ROOM YOU ARE NOT IN GIVES NO COUNT, NOT A ZERO. That is the page's
   own sentence, eighty lines below: *"Conversation, membership and deal flow
   hide separately. An outsider gets no count, not a zero."* A shut door drawing
   "0 jobs" would be this object contradicting the rule it exists to illustrate
   — so a walled room's door carries its ROUTE where an open one carries its
   figure, and the two are the same size.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION: being let into a
   room. Join one and its door opens and its work appears behind it — not
   because anything animated, but because the record now says you may see it.

   MOTION SOURCE · the figures are Motion+'s `AnimateNumber` through this
   product's `SpringNum`, motion://docs/react/react-animate-number. ⛔ The doors
   do not open on arrival. A door that swings open when the page loads tells a
   visitor they are inside a room they may not be in — which is the one thing
   this object must never say — so every door is drawn in its true state in the
   served HTML.                                                                 */

const ROUTE_WORD: Record<string, string> = {
  invitation: "by invitation",
  application: "open to apply",
  bar: "clear the bar",
};

export function TheDoors({ rooms, behind }: {
  /* ⛔ `ink` IS RESOLVED ON THE SERVER BY `inkOn`, NOT ASSUMED HERE. The first
     version drew the figure in `--color-paper` on the room's own hue, and the
     contrast lens failed forty strings at once: several of the twelve hues are
     pale, and white on a pale yellow reads 2.05:1 against a 4.5 floor. Which
     ink a hue takes is a measurement, and `palette.ts` already owns the
     arithmetic — a component that guesses it is a second opinion about the
     palette. ⚑ And `AnimateNumber`'s digit ladder multiplies the mistake by
     ten, which is the second time this round one colour failed ten strings. */
  rooms: { id: string; name: string; hue: string; ink: string; mine: boolean; route: string; scoped: number | null }[];
  /** the headline figure this object exists to explain */
  behind: number;
}) {
  if (!rooms.length) return null;
  const mine = rooms.filter((r) => r.mine).length;

  return (
    <div className="td">
      <div className="td-head">
        <span className="td-eyebrow">Where the {behind} went</span>
        <span className="td-say">
          Nine rooms. You are inside <b>{mine}</b> of them, and those are the only ones that will show you a figure.
        </span>
      </div>

      <div className="td-row">
        {rooms.map((r) => (
          <Link key={r.id} href={`/society/${r.id}`} className="td-door"
            data-in={r.mine ? "true" : undefined}
            style={{ ["--td-hue" as string]: r.hue, ["--td-ink" as string]: r.ink }}
            aria-label={r.mine
              ? `${r.name} — you are inside, ${r.scoped ?? 0} jobs scoped to it`
              : `${r.name} — you are not inside; ${ROUTE_WORD[r.route] ?? r.route}`}>
            <span className="td-leaf">
              {r.mine && r.scoped !== null
                ? <SpringNum value={r.scoped} size={17} weight={800} tone="var(--td-ink)" />
                : <span className="td-shut" aria-hidden />}
            </span>
            <span className="td-name">{r.name}</span>
            <span className="td-route">{r.mine ? "jobs inside" : ROUTE_WORD[r.route] ?? r.route}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
