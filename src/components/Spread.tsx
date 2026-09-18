"use client";
import * as React from "react";
import Link from "next/link";
import { DOMAIN_HUE } from "@/lib/palette";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { money } from "@/lib/fmt";
import type { SpreadRow } from "@/lib/consensus";

/* THE SPREAD — every settled price in every field, plotted.

   The Consensus was a door with nothing behind it: a surface titled "What
   everything actually costs" whose entire content was four links. Somebody
   arriving there reaches for prices, so this is prices.

   Reference, image opened: Operate (refero style a0f473eb). Its hero is "a dense
   abstract data landscape made from scattered outlined circles, a flowing band,
   and a trail of light markers, all floating inside a faint ruled grid with an
   almost hand-plotted quality", and the axis is capped with bracketed labels —
   ⊦Chaos⊣ … ⊦Clarity⊣. It reads like a technical chart on an archived record
   sheet rather than like a dashboard, which is exactly the register for a page
   whose whole argument is that these numbers came from real rows.

   Taken: the dotted vertical rules running the full height, the outlined circles
   as the data, the soft band behind them for density, the filled marker for the
   one value that matters, and the bracketed end-caps on the axis. NOT taken: its
   green. Every row is drawn in its own field's hue.

   Log scale, because a market that settles at £700 and at £1.03m cannot be read
   on a linear axis — and the gridlines say so rather than hiding it. */

const mfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

/* ─── ROUND 9V · V-F3 · THE PRICE, PLACED — the Consensus's signature ────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. This tab is titled "What everything
   actually costs" and it drew every settled price in every field — **and there
   was nothing you could ask it.** A consensus is not a picture of a
   distribution; it is the thing you check a number against. Somebody arrives
   here holding a price in their head, and the page could not take it.

   Name a price and it lands on the plot: a rule down all twelve fields at that
   figure, and every row says where the number sits in ITS OWN market — "above
   68% of what Security & Audit has settled". The same £24,000 is generous in
   one field and derisory in another, and twelve answers to one question is the
   only honest reading this page can give.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION: naming a price.
   The percentile is counted over the field's real settled points, not modelled
   — so a field that is too thin to price says so instead of answering, exactly
   as its row already does.

   MOTION SOURCE · the rule and the per-row reading move on the product's own
   `ui` token from `motion.theme.ts`, in `globals.css`, so placing a price feels
   like every other state change in Pantara. ⛔ There is no entrance: at rest
   there is no price and no rule, the plot is exactly what it was, and the
   instrument appears in answer to an act rather than on arrival. */
export function Spread({ rows, low, high }: { rows: SpreadRow[]; low: number; high: number }) {
  const [ask, setAsk] = React.useState("");
  const mark = ask ? Number(ask.replace(/[^0-9]/g, "")) : NaN;
  const placed = Number.isFinite(mark) && mark > 0 ? mark : null;
  /* the ruled grid: decade gridlines inside the actual range */
  const lo = Math.log10(Math.max(1, low));
  const hi = Math.log10(Math.max(10, high));
  /* ⛔ 9V · V-H2 · ROUNDED, AND THE HYDRATION LOG IS WHY. This returned a raw
     double — `40.834022408040006` — straight into an inline `left`. Two things
     then go wrong at once and both are invisible until you read the console:
     the BROWSER parses the declaration and rounds it to six significant digits,
     so the DOM says `40.834%` while React's client value is still the long
     string; and Node and V8's DOM print the same double's last digit
     differently (`…04001` against `…040006`). React compares the two and
     reports a tree that "hydrated but some attributes didn't match".

     ⚑ It only became visible when this file turned into a client component to
     carry the price instrument — as a server component nothing ever compared
     the two. **A precision a stylesheet cannot hold is a precision that will
     disagree with itself the moment anything hydrates.** Three decimals is
     finer than a pixel on any width this product renders at. */
  const at = (v: number) => Number(((Math.log10(Math.max(1, v)) - lo) / (hi - lo) * 100).toFixed(3));

  const ticks: { v: number; major: boolean }[] = [];
  for (let e = Math.floor(lo); e <= Math.ceil(hi); e++) {
    for (const m of [1, 2, 5]) {
      const v = m * 10 ** e;
      if (v >= low && v <= high) ticks.push({ v, major: m === 1 });
    }
  }

  return (
    <div style={{ display: "grid", gap: 0, position: "relative" }}>
      {/* the dotted rules, edge to edge and behind everything (Operate) */}
      <div aria-hidden style={{ position: "absolute", inset: "26px 0 30px", pointerEvents: "none" }}>
        {ticks.map((t) => (
          <span key={t.v} className={t.major ? undefined : "sp-minor"} style={{
            position: "absolute", left: `${at(t.v)}%`, top: 0, bottom: 0, width: 1,
            backgroundImage: "repeating-linear-gradient(to bottom, var(--color-line) 0 3px, transparent 3px 7px)",
          }} />
        ))}
      </div>

      {/* ⛔ THE INSTRUMENT. It is an input and not a slider: a person checking a
          price has an exact number in mind, and a slider would make them
          approximate the one thing they are certain about. */}
      <div className="sp-ask">
        <label>
          <span>Where does a price sit?</span>
          <span className="sp-ask-field">
            <i>£</i>
            <input value={ask} inputMode="numeric" placeholder="24,000"
              onChange={(e) => setAsk(e.target.value.replace(/[^0-9,]/g, ""))}
              className="fig" aria-label="A price, in pounds" />
          </span>
        </label>
        {placed !== null
          ? <span className="sp-ask-say">Every field below says where {mfig(placed)} sits in its own settled history.</span>
          : <span className="sp-ask-say">The same figure is generous in one field and derisory in another. This says which.</span>}
      </div>

      {/* the axis, capped the way Operate caps its own */}
      <div style={{ position: "relative", height: 26, marginBottom: 0 }}>
        {ticks.map((t) => {
          /* ⛔ ROUND NINE, SHARED CHROME · THE ONLY PAGE-LEVEL HORIZONTAL
             SCROLL IN THE PRODUCT, and two pixels of it. A tick centred on its
             own value hangs half its label past the axis at the ends, which at
             1440 falls inside the page's padding and at 390 pushed the document
             to 392px wide. The first and last ticks hold their edge instead of
             centring; every tick between them still centres on its value,
             because that is what makes an axis readable. */
          const pos = at(t.v);
          const edge = pos <= 1 ? "start" : pos >= 99 ? "end" : null;
          return (
            <span key={t.v} className={`fig ${t.major ? "" : "sp-minor"}`} style={{
              position: "absolute", top: 4,
              ...(edge === "start" ? { left: 0 } : edge === "end" ? { right: 0 } : { left: `${pos}%`, transform: "translateX(-50%)" }),
              fontSize: 10, color: "var(--color-ink-3)", whiteSpace: "nowrap",
            }}>{mfig(t.v)}</span>
          );
        })}
      </div>

      {rows.map((r, i) => {
        const h = DOMAIN_HUE[r.domain];
        /* counted over the field's REAL settled points, never modelled */
        const pct = placed === null || r.thin || r.closed || !r.points.length
          ? null
          : Math.round((r.points.filter((p) => p.gbp <= placed).length / r.points.length) * 100);
        return (
          <Link key={r.domain} href={`/market?d=${r.domain}`} className="sp-row" style={{ display: "block", position: "relative" }}>
            <div className="sp-cell" style={{
              position: "relative", borderTop: "1px solid var(--color-line-2)",
              ["--delay" as string]: `${Math.min(280, i * 30)}ms`,
            }}>
              {/* the field's name, sitting on the plot rather than in a column */}
              <span style={{
                position: "absolute", left: 0, top: 5, zIndex: 3,
                display: "inline-flex", alignItems: "center", gap: 7,
                background: "var(--color-paper)", paddingRight: 9,
              }}>
                <span aria-hidden style={{ width: 8, height: 8, borderRadius: 2, background: h.solid }} />
                <span style={{ fontSize: 13, fontWeight: 650, letterSpacing: "-0.01em" }}>{DOMAIN_BY_ID[r.domain].name}</span>
                {/* ⛔ A CLOSED FIELD HAS NO COUNT, NOT A ZERO. Gating the
                    distribution emptied the settled set, and the row started
                    printing "0 settled · £0" beside a caption saying the field
                    is not open — a figure contradicting its own refusal, which
                    is the third time this round the same shape has appeared.
                    Absence, not zero. */}
                <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-2)" }}>
                  {r.closed ? "" : r.thin ? "too thin to price" : `${r.n} settled`}
                </span>
                {pct !== null && (
                  <span className="sp-pct">
                    above <b>{pct}%</b> of it
                  </span>
                )}
              </span>

              {/* the named price, down every field at once */}
              {placed !== null && !r.closed && (
                <span aria-hidden className="sp-mark" style={{ left: `${at(placed)}%` }} />
              )}

              {!r.thin && !r.closed && (
                <>
                  {/* the density band: where the middle half of the field landed */}
                  <span aria-hidden className="sp-band" style={{
                    position: "absolute", left: `${at(r.p25)}%`, width: `${at(r.p75) - at(r.p25)}%`,
                    top: 26, height: 14, borderRadius: "var(--r-pill)",
                    /* ⛔ 9V · LONGHAND. Making this file a client component to
                       carry the price instrument meant it now renders on the
                       server AND hydrates, and React reported a mismatch on
                       every inline `background` and `border` SHORTHAND in the
                       plot — the server serialises the shorthand, the client
                       sets longhands, and the two are not the same property
                       set. A shorthand in an inline style is a hydration
                       hazard the moment a server component becomes a client
                       one, which is V-H2 in one line. */
                    backgroundColor: `color-mix(in srgb, ${h.solid} 20%, transparent)`,
                    transformOrigin: "left center",
                  }} />

                  {/* every settlement, outlined, the way Operate scatters its own */}
                  {r.points.map((p) => (
                    <span key={p.code} title={`${p.code} · ${mfig(p.gbp)}`} aria-hidden style={{
                      position: "absolute", left: `${at(p.gbp)}%`, top: 27,
                      width: 12, height: 12, marginLeft: -6, borderRadius: "var(--r-pill)",
                      borderWidth: 1.5, borderStyle: "solid", borderColor: h.solid,
                      backgroundColor: "var(--color-paper)", zIndex: 1,
                    }} />
                  ))}

                  {/* the median, filled — the one number this page is about */}
                  <span aria-hidden style={{
                    position: "absolute", left: `${at(r.median)}%`, top: 24,
                    width: 18, height: 18, marginLeft: -9, borderRadius: "var(--r-pill)",
                    backgroundColor: h.solid,
                    borderWidth: 2, borderStyle: "solid", borderColor: "var(--color-paper)", zIndex: 2,
                  }} />
                  <span className="fig" style={{
                    position: "absolute", left: `${at(r.median)}%`, top: 3, transform: "translateX(-50%)",
                    fontSize: 11.5, fontWeight: 750, color: h.deep, zIndex: 3, whiteSpace: "nowrap",
                    background: "var(--color-paper)", padding: "0 4px",
                  }}>{mfig(r.median)}</span>
                </>
              )}

              {/* ⛔ ROUND NINE · THIS BRANCH HAD NEVER RENDERED. `thin` was 0
                  across the whole tab, because the distribution counted settled
                  rows in categories the product says have never opened. Two
                  fields reach it now — and they reach it for a different reason
                  from "too few rows", so they say a different thing. */}
              {r.closed ? (
                <span style={{ position: "absolute", left: "50%", top: 16, transform: "translateX(-50%)", fontSize: 11.5, color: "var(--color-ink-2)" }}>
                  not open yet — no distribution
                </span>
              ) : r.thin ? (
                <span style={{ position: "absolute", left: "50%", top: 16, transform: "translateX(-50%)", fontSize: 11.5, color: "var(--color-ink-2)" }}>
                  under three settlements — no figure is printed
                </span>
              ) : null}
            </div>
          </Link>
        );
      })}

      <div style={{ position: "relative", height: 30, borderTop: "1px solid var(--color-line-2)", paddingTop: 9 }}>
        <span className="fig" style={{ position: "absolute", left: 0, fontSize: 11.5, color: "var(--color-ink-3)" }}>⊦ {mfig(low)} cheapest settled</span>
        <span className="fig" style={{ position: "absolute", right: 0, fontSize: 11.5, color: "var(--color-ink-3)" }}>dearest settled {mfig(high)} ⊣</span>
      </div>
    </div>
  );
}
