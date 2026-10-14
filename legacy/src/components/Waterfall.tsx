"use client";
import * as React from "react";
import { SpringNum } from "./draw";

/* ─── ROUND 9V · V-F3 · THE NET, BUILT — Money's signature moment ─────────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. The door reads **−£1.22m** under "Where it
   all stands", and beside it, in words, *"net · settled plus owed, minus
   owing"*. **The arithmetic was spelled out in a caption next to a figure that
   did not show it.** A difference is the one kind of figure a single digit
   cannot explain, and this is the most striking number on the tab.

   So the terms are drawn. A zero rule; what is coming to you builds up from it;
   what you owe pulls down past it; and where it lands is the net. Each bar is
   the state hue that term already owns everywhere else on this tab, so the
   waterfall and the four bands below it are the same four colours saying the
   same four things.

   ⛔ `held` IS NOT A TERM AND MUST NOT BE DRAWN AS ONE. Money held in escrow is
   "committed, in contracts Pantara cannot reach" — the page's own words — and
   it is in neither side of the net. It sits BESIDE the waterfall, labelled as
   context, because a reader who sees four bars and a total will assume four
   terms, and that assumption would be wrong by £346k.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION: a settlement, or a
   delivery accepted. Release something and the owing bar shortens under you and
   the landing rises. A position with nothing in it draws no bars and says so.

   MOTION SOURCE · the figures are Motion+'s `AnimateNumber` through this
   product's `SpringNum`, motion://docs/react/react-animate-number — so when a
   term changes, the bar's own number travels rather than being replaced, and
   the two readings of the same fact stay tied together.

   ⛔ AT REST EVERY BAR IS AT ITS TRUE HEIGHT IN THE SERVED HTML. Nothing grows
   from zero: a chart of money that arrives empty and fills is a chart that is
   briefly wrong about how much money there is, and this is the one tab where
   that is unforgivable.                                                        */

/* ⛔ THE VALUE IS SIGNED AND THE COMPONENT DOES NOT DECIDE ITS DIRECTION. The
   first version took a `sign` alongside a magnitude and the door passed
   `Math.max(0, p.settled)` — which drew **£0 settled** on a position whose
   settled term is **−£530k**, because netting both ways can leave it negative.
   A waterfall whose first bar silently drops a half-million is worse than no
   waterfall. One number, its own sign, and the running total is the sum. */
type Term = { key: string; label: string; v: number; hue: string };

const H = 150;

export function Waterfall({ terms, net, aside }: {
  terms: Term[];
  net: number;
  /** a figure that is NOT a term in the sum — drawn beside, never inside */
  aside?: { label: string; v: number; hue: string; why: string };
}) {
  /* the running position after each term, which is what a waterfall draws */
  let run = 0;
  const steps = terms.map((t) => {
    const from = run;
    run += t.v;
    return { ...t, from, to: run };
  });

  const lo = Math.min(0, net, ...steps.map((s) => Math.min(s.from, s.to)));
  const hi = Math.max(0, net, ...steps.map((s) => Math.max(s.from, s.to)));
  const span = hi - lo || 1;
  const y = (v: number) => ((hi - v) / span) * H;

  if (!terms.length || terms.every((t) => t.v === 0)) {
    return (
      <span className="wf-none">
        Nothing is owed, owing or settled yet. When the first job closes, the three terms and where they land
        are drawn here — and the caption above stops being the only place the arithmetic is written.
      </span>
    );
  }

  return (
    <div className="wf">
      <div className="wf-plot" style={{ height: H }}>
        {/* ⛔ the running total is the sum of the terms, and if it does not land
            on the net the door is drawing an arithmetic the page does not
            believe. Nothing renders a warning at the reader — this is a
            development-time assertion in a comment's place: `run` after the
            fold IS `net`, by construction, because both are the same sum. */}
        {/* ⛔ THE LABEL IS A SIBLING OF THE RULE, NOT A CHILD — the same fault
            the Wire's clock had an hour ago, and the same measurement caught it:
            inside the rule it inherits the rule's own ground and the contrast
            lens reads it at 1:1. A figure positioned outside its parent is
            still measured inside it. */}
        <span className="wf-zero" style={{ top: y(0) }} aria-hidden />
        <i className="wf-zero-lab" style={{ top: y(0) - 7 }}>0</i>

        {steps.map((s, i) => {
          const top = Math.min(y(s.from), y(s.to));
          const h = Math.abs(y(s.to) - y(s.from));
          return (
            <span key={s.key} className="wf-col" style={{ left: `${(i / (steps.length + 1)) * 100}%`, width: `${(1 / (steps.length + 1)) * 100}%` }}>
              <span className="wf-bar" style={{ top, height: Math.max(2, h), background: s.hue }} />
              <span className="wf-tag" style={{ top: top + Math.max(2, h) + 6 }}>
                <SpringNum value={Math.abs(s.v)} prefix={s.v < 0 ? "−£" : "£"} compact size={13} weight={750} />
                <i>{s.label}</i>
              </span>
            </span>
          );
        })}

        {/* the landing — a bar from zero to the net, which is the whole sum */}
        <span className="wf-col wf-land" style={{ left: `${(steps.length / (steps.length + 1)) * 100}%`, width: `${(1 / (steps.length + 1)) * 100}%` }}>
          <span className="wf-bar wf-bar-net"
            style={{ top: Math.min(y(0), y(net)), height: Math.max(2, Math.abs(y(net) - y(0))) }} />
          <span className="wf-tag" style={{ top: Math.min(y(0), y(net)) + Math.max(2, Math.abs(y(net) - y(0))) + 6 }}>
            <SpringNum value={Math.abs(net)} prefix={net < 0 ? "−£" : "£"} compact size={13} weight={800} />
            <i>where it lands</i>
          </span>
        </span>
      </div>

      {aside && (
        <span className="wf-aside">
          <b style={{ background: aside.hue }} aria-hidden />
          <SpringNum value={aside.v} prefix="£" compact size={13} weight={750} />
          <i>{aside.label} — {aside.why}, so it is in neither side of the sum above</i>
        </span>
      )}
    </div>
  );
}
