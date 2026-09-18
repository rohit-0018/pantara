"use client";
import * as React from "react";

/* ─── ROUND 9V · V-F3 · THE TWO CLOCKS — the Workroom's signature ─────────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. A call is the one object in this product
   that happens **at a single instant in two places at once**. Everything else —
   a job, a settlement, a post — has one time. This tab is where two people
   agree on a moment, and the moment is the only thing about it that can be
   misunderstood.

   Two dials, one per party, showing the same instant on each person's own wall
   clock. Not two numbers side by side: a clock FACE, because the thing a reader
   is actually checking is whether 11:00 there is a reasonable hour, and a hand
   pointing at the top of the morning says that faster than four digits do.

   ⛔ AND ONE CLOCK WHEN THERE IS ONE CLOCK, WHICH IS THE FAULT THIS REPLACES.
   The door rendered **"11:00 Paris   11:00 Paris"** — the same time, twice,
   under the tab's next event. The reason is in the call site: a DEADLINE has no
   counterparty, so the old component was handed `b={myTz}`, the caller's own
   zone, and dutifully drew it twice. A component that draws whatever it is
   given cannot be blamed for that; a component that knows what it means can
   refuse. When the two zones are the same it draws one dial and says they share
   a clock, and a deadline draws one because a deadline is not a meeting.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION: two people
   agreeing a time. Move the call and both hands move. Book with somebody in the
   same city and the second dial does not appear at all.

   MOTION SOURCE · the hands move on the product's own `ui` token from
   `motion.theme.ts`, in `globals.css`, so rescheduling reads like every other
   state change in Pantara. ⛔ There is no sweep on arrival: a clock that spins
   up to its time is a clock that is wrong for the length of the spin, and the
   whole point of this object is that it is right.                              */

/* ⛔ 9V · V-H2 · EVERY COORDINATE IS ROUNDED, AND THIS IS THE SECOND TIME THIS
   ROUND. The Consensus's plot hit it first: a raw double in an SVG attribute
   disagrees with itself across hydration, because the browser parses the
   attribute and normalises it while React's client value keeps the full string,
   and Node and V8 print the same double's last digit differently. `npm run
   walk` caught this one before the browser did, at both widths.

   **A precision the DOM cannot hold is a precision that will disagree with
   itself the moment anything hydrates** — and two decimals on a 40px dial is
   finer than a device pixel. */
const r2 = (n: number) => Number(n.toFixed(2));

const clock = (at: number, offset: number) => {
  const d = new Date(at + offset * 3_600_000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};

function Face({ at, offset, label, sub }: { at: number; offset: number; label: string; sub?: string }) {
  const d = new Date(at + offset * 3_600_000);
  const h = d.getUTCHours() % 12, m = d.getUTCMinutes();
  /* ⛔ the hour hand carries the minutes too. An hour hand parked on the hour
     at 11:55 is a clock lying by five minutes, which on a scheduling surface is
     the only lie that matters. */
  const hourDeg = (h + m / 60) * 30;
  const minDeg = m * 6;
  /* the small hours read differently from the working day, and that is the
     thing a reader is checking. Drawn, not written. */
  const hour24 = d.getUTCHours();
  const awkward = hour24 < 8 || hour24 >= 20;

  return (
    <span className="tc-face" data-awkward={awkward ? "true" : undefined}>
      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden>
        <circle cx="20" cy="20" r="18" className="tc-dial" />
        {[0, 3, 6, 9].map((k) => (
          <line key={k} className="tc-tick"
            x1={r2(20 + 14.5 * Math.sin((k / 12) * 2 * Math.PI))} y1={r2(20 - 14.5 * Math.cos((k / 12) * 2 * Math.PI))}
            x2={r2(20 + 16.5 * Math.sin((k / 12) * 2 * Math.PI))} y2={r2(20 - 16.5 * Math.cos((k / 12) * 2 * Math.PI))} />
        ))}
        <line className="tc-hour" x1="20" y1="20"
          x2={r2(20 + 8.5 * Math.sin((hourDeg * Math.PI) / 180))} y2={r2(20 - 8.5 * Math.cos((hourDeg * Math.PI) / 180))} />
        <line className="tc-min" x1="20" y1="20"
          x2={r2(20 + 13 * Math.sin((minDeg * Math.PI) / 180))} y2={r2(20 - 13 * Math.cos((minDeg * Math.PI) / 180))} />
        <circle cx="20" cy="20" r="1.6" className="tc-pin" />
      </svg>
      <span className="tc-read">
        <b className="fig">{clock(at, offset)}</b>
        {/* ⛔ ROUND ELEVEN · N2 · THE PLACE NAME IS INLINE AND FULL INK, AND
            THE STYLESHEET LOST THREE ATTEMPTS TO PUT IT THERE. On the
            Workroom's pink tint `--color-ink-3` reads 4.14:1, `--color-ink-2`
            4.47 and the room's own second step no better — all short of 4.5
            at 11.5px, on the half of a two-clock reading that says WHERE. The
            time is the figure; the place is what makes it mean anything.
            ⚑ Inline because this round has already learned the rule the hard
            way in `--motion-ui-pace`: an inline declaration beats a stylesheet
            one, and here that is what is wanted rather than what went wrong. */}
        <i style={{ color: "var(--color-ink)" }}>{label}</i>
        {sub && <i className="tc-sub">{sub}</i>}
      </span>
    </span>
  );
}

export function TwoClocks({ at, a, b, deadline }: {
  at: number;
  a: { label: string; offset: number };
  b: { label: string; offset: number };
  /** a deadline is not a meeting: it has one time, in yours */
  deadline?: boolean;
}) {
  const same = deadline || (a.offset === b.offset && a.label === b.label);
  return (
    <div className="tc">
      <Face at={at} offset={a.offset} label={a.label}
        sub={same && !deadline ? "the same clock for both of you" : undefined} />
      {!same && <Face at={at} offset={b.offset} label={b.label} />}
    </div>
  );
}
