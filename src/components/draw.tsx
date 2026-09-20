"use client";
import * as React from "react";
import Link from "next/link";
import { money } from "@/lib/fmt";
import { below, rung } from "@/lib/type";
import { motion, useInView, useMotionValue, useSpring, useReducedMotion, animate } from "motion/react";
import { useBoxRect } from "./usebox";
import { AnimateNumber } from "motion-plus/react";

/* ─────────────────────────────────────────────────────────────────────────────
   Figures are drawn, and they are CORRECT AT REST.

   Nothing here renders an animation start value. A number's resting text is its
   real value, in the served HTML, before any JavaScript runs. A bar's resting
   width is its real width. Motion is added on top: a figure springs when the
   record moves it, and geometry eases in on arrival from a state that is already
   readable. No observer gates any of it.
   ──────────────────────────────────────────────────────────────────────────── */

const UI_SPRING = { type: "spring" as const, stiffness: 380, damping: 32 };
const FIG_SPRING = { stiffness: 160, damping: 24, restDelta: 0.01 };

/* ⛔ ROUND ELEVEN · N5 · THE COMPACT BRANCH IS `money()` AND NOT A SECOND
   OPINION. `FOUND-NOT-FIXED.md` 5 recorded three formatters disagreeing; driven
   again for this fix, they are worse than recorded:

       £6,300     gbpShort £6k      · this file £6.3k  · money £6.3k
       £12,500    gbpShort £13k     · this file £12.5k · money £12.5k
       £5,900,000 gbpShort £5.9m    · this file £5.9m  · money £5.90m

   **`gbpShort` rounds £12,500 UP to £13k** — a price a reader could quote that
   the record does not hold — and this file printed one decimal at millions
   where `money` prints two. `fmt.ts`'s `money` is the canonical one: it is
   what `Money` renders, it splits figure from unit for the product's own
   typographic grammar, and its two-decimals-under-£10m is a stated decision
   with a comment. One function, three call sites. */
function fmt(v: number, d: number, compact?: boolean) {
  const n = Math.abs(v), sign = v < 0 ? "−" : "";
  if (compact) {
    const m = money(n);
    return `${sign}${m.figure}${m.unit}`;
  }
  return `${sign}${n.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
}

/* ─── ROUND 9V · V-F1 · ONE PARSER FOR A FIGURE THAT ARRIVES AS A STRING ─────
   Half the figures in this product are handed to a component already formatted
   — "£387k", "14mo", "43" — because the server did the formatting and a string
   is what crosses the boundary. `Doorway` grew a parser for exactly this while
   the Market's door was built, and `KeyLine` needed the same one an hour later.
   Two copies of a number parser is how £6.71m became £6.7m the first time.

   ⛔ IT REFUSES RATHER THAN GUESSES. Anything that is not `[prefix]digits
   [suffix]` comes back untouched as the string it was — "14mo" keeps its unit,
   "—" stays a dash, and a label that merely looks numeric is never coerced into
   a figure. And the decimals are read OFF THE STRING, never assumed, which is
   the whole of the £6.71m fault. */
export function FigText({ value, size, weight, className, style, tone }: {
  value: string; size: number; weight: number; className?: string; style?: React.CSSProperties; tone?: string;
}) {
  const m = /^([£$€]?)(-?[\d,.]+)([kmb%]?)$/i.exec(value.trim());
  const n = m ? Number(m[2].replace(/,/g, "")) : NaN;
  /* ⛔ THE REFUSAL PATH HAS TO CARRY THE TYPE, AND THE FIRST VERSION DROPPED IT.
     "14mo" takes this branch — the unit is two letters, not one — and rendered
     at the inherited size beside nine figures at 19px, so the key line had one
     figure visibly smaller than the rest. A fallback that changes how a value
     LOOKS is not a fallback; it is a second design. */
  if (!m || !Number.isFinite(n)) {
    return (
      <span className={className} data-figure={value}
        style={{ fontSize: size, fontWeight: weight, color: tone, ...style }}>{value}</span>
    );
  }
  return (
    <span className={className} style={{ color: tone, ...style }}>
      <SpringNum value={n} prefix={m[1] || undefined} suffix={m[3] || undefined}
        decimals={(m[2].split(".")[1] ?? "").length} size={size} weight={weight} tone={tone}
        display={className?.includes("display")} />
    </span>
  );
}

/** A figure. Always shows its true value; springs to a new one when the record moves. */
export function SpringNum({
  value, decimals = 0, prefix, suffix, size = 32, weight = 700, tone, compact, display, className,
}: {
  value: number; decimals?: number; prefix?: string; suffix?: string; size?: number;
  weight?: number; tone?: string; compact?: boolean; display?: boolean; className?: string;
}) {
  const resting = fmt(value, decimals, compact);
  const [text, setText] = React.useState(resting);
  const first = React.useRef(true);
  /* has this figure ever shown a different value? Until it has, it is text. */
  const born = React.useRef(value);
  const [moved, setMoved] = React.useState(false);
  React.useEffect(() => { if (value !== born.current) setMoved(true); }, [value]);
  const reduced = useReducedMotion();
  const mv = useMotionValue(value);

  React.useEffect(() => {
    if (first.current) { first.current = false; mv.set(value); setText(fmt(value, decimals, compact)); return; }
    if (reduced) { mv.set(value); setText(fmt(value, decimals, compact)); return; }
    /* MOTION SOURCE · a figure springing to a new value.
       Motion's imperative `animate()` driving a motion value, subscribed to
       with `.on("change")` — the pattern used the same way in
       motion://examples/react/line-graph, where AnimateNumber drives a cursor
       annotation off a live value.
       ⛔ The resting text is the REAL value, rendered on the server, before any
       of this runs. The spring is only the journey between two true figures,
       and under reduced motion there is no journey at all.
       ⚑ Motion+ ships `AnimateNumber` for exactly this; replaced in BRIEF-8 M4. */
    const controls = animate(mv, value, { type: "spring", ...FIG_SPRING });
    return () => controls.stop();
  }, [value, decimals, compact, mv, reduced]);

  React.useEffect(() => mv.on("change", (v) => setText(fmt(v, decimals, compact))), [mv, decimals, compact]);

  const wrap: React.CSSProperties = {
    fontSize: size, fontWeight: weight, color: tone,
    letterSpacing: display ? "-0.05em" : "-0.035em",
    lineHeight: display ? 0.92 : undefined,
    whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums",
  };
  const cls = `${display ? "display" : "fig"}${className ? ` ${className}` : ""}`;
  /* ⛔ ROUND ELEVEN · T5 · THE UNIT TAKES A RUNG, NOT A RATIO. `size * 0.66`
     and `size * 0.56` put two off-ladder values on screen for every money
     figure in the product — measured as `8.4 · 9.9 · 10.9 · 11.8 · 21.1`,
     every one of them a £ or a k. Two rungs below the figure keeps the unit
     subordinate and keeps it countable. */
  const unit = below(size, 2);
  const pre = prefix ? <span style={{ fontSize: unit, color: "var(--room-ink-3)" }}>{prefix}</span> : null;
  const post = suffix ? <span style={{ fontSize: unit, color: "var(--room-ink-3)", marginLeft: 1 }}>{suffix}</span> : null;

  /* §M4 · MOTION SOURCE · Motion+'s `AnimateNumber`
     (motion://docs/react/react-animate-number, demonstrated at
     motion://examples/react/number-counter, MotionScore A). 2.5kb on top of
     Motion, built on its layout animations: each DIGIT travels to its new value
     rather than the whole string being re-rendered from a spring. This product
     had a home-made version of exactly that and the real one is better at it.

     ⛔ IT DOES NOT TAKE EVERY FIGURE, AND THE REASON IS IDENTITY.
     `AnimateNumber` formats through `Intl.NumberFormat`, which renders compact
     numbers as "62M" and "35K". Pantara renders them as "£62.4m" and "35.4k" —
     one decimal, lower case — and that is not a preference, it is on every
     surface in the product and in `fmt.ts` where the whole build reads it.
     Intl cannot produce it. So a COMPACT figure keeps the product's own
     formatter driven by a motion value, and every plain figure — which is most
     of them: counts, positions, days, scores — is the real component.

     Both are correct at rest: the resting text is the true value in the served
     HTML, and `data-figure` carries it for the walk either way. */
  /* ⛔ ROUND THREE N4 · EVERY HEADLINE FIGURE IN THE PRODUCT HAD NO ACCESSIBLE
     VALUE. Playwright's ARIA snapshot of the Workshop's "Ready now" tile, in
     full:

         - text: Ready now nothing free to start

     The number is absent. `AnimateNumber` renders a stack of digit spans — each
     one carrying its own `aria-label` for the digit — with no label, no
     `aria-hidden` and no role on the wrapper, so assistive technology is offered
     a column of digits or nothing at all. `data-figure` carried the true value
     for `walk` and nothing carried it for a person. Sighted readers of the block
     band get `0 · 4 · 1 · 3 · £892,920`; everyone else gets the label and the
     caption with the figure missing.

     `draw.tsx` is read by eighteen tabs, so this was the same on every band,
     every dial and every stat in the build. The wrapper states the whole figure
     — prefix, number and unit, as it reads — and the moving parts are hidden
     from the tree beneath it. ONE ATTRIBUTE, and the resting text is unchanged.

     ⚑ `role="img"` rather than `text`: the reel is a rendering of a number, and
     an `aria-label` on a plain span is not reliably announced. */
  const spoken = `${prefix ?? ""}${resting}${suffix ? ` ${suffix}` : ""}`;

  /* ─── ROUND ELEVEN · B1 · A FIGURE BECOMES A SPRINGING FIGURE THE FIRST TIME
     IT MOVES, AND UNTIL THEN IT IS A STRING ────────────────────────────────

     ⛔ MEASURED, AND IT IS THE REAL CAUSE OF THE MARKET'S WEIGHT. `/market`
     serves **9,434 elements**, and `.bw` — the wall of sixty-one brick cells —
     is **7,421 of them, 79%**. Inside that, **73 `AnimateNumber` instances**
     each render a ladder of `number-section-*` spans, one stack per digit.
     Round 9V's F1 sweep put a spring on every figure in the product; on a card
     wall, **not one of those figures can change without a navigation**, which
     re-renders the page anyway.

     ⚑ THE PRINCIPLE IS THIS BUILD'S OWN, FROM `STILL.md` IN 9V: *"a spring
     that can never spring is a mechanism spent on nothing."* I wrote that
     about the Work bands' counts and then spent it sixty-one times on the
     Market's cards in the same round.

     ⛔ AND THE TEST DOES NOT NEED A PROP. A figure that has never changed
     since it mounted cannot have anything to animate FROM — so it renders as
     text, and the frame its value first differs it becomes the real component
     and springs from the value it was showing. Nothing is configured, nothing
     is guessed, and a figure that DOES move behaves exactly as it did.

     *Reverse by:* initialising `moved` to `true`. */
  if (!moved) {
    return (
      <span className={cls} data-figure={resting} style={wrap} role="img" aria-label={spoken}>
        <span aria-hidden="true" style={{ display: "contents" }}>{pre}{resting}{post}</span>
      </span>
    );
  }

  if (!compact) {
    return (
      <span className={cls} data-figure={resting} style={wrap} role="img" aria-label={spoken}>
        <span aria-hidden="true" style={{ display: "contents" }}>
        {pre}
        <AnimateNumber
          format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }}
          locales="en-GB"
          transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 160, damping: 24 }}
        >{value}</AnimateNumber>
        {post}
        </span>
      </span>
    );
  }

  /* the compact branch renders real TEXT, so it is already announced — but it
     announces "£62.4" then "m" as separate runs, and the unit belongs to the
     figure. One label, same rule. */
  return (
    <span className={cls} data-figure={resting} style={wrap} role="img" aria-label={spoken}>
      <span aria-hidden="true" style={{ display: "contents" }}>
        {pre}
        {text}
        {post}
      </span>
    </span>
  );
}

/** A standing: an arc for the score, a wider lighter arc for its interval. */
export function Dial({
  score, lo, hi, size = 132, tone = "var(--color-verified)", label, sub, empty,
}: { score: number; lo: number; hi: number; size?: number; tone?: string; label?: string; sub?: string; empty?: boolean }) {
  const r = size / 2 - 11;
  const c = 2 * Math.PI * r;
  const SWEEP = 0.76;
  const arc = (p: number) => c * SWEEP * Math.max(0, Math.min(1, p));
  const rot = `rotate(${90 + (1 - SWEEP) * 180} ${size / 2} ${size / 2})`;

  return (
    <div style={{ display: "grid", placeItems: "center", position: "relative", width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: "block", position: "absolute", inset: 0 }}
        role="img" aria-label={empty ? "No record yet" : `Standing ${score} of 100, 90% interval ${lo} to ${hi}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-sunk)" strokeWidth="11" strokeLinecap="round"
          strokeDasharray={`${arc(1)} ${c}`} transform={rot} />
        {!empty && (
          <>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone} strokeOpacity={0.26} strokeWidth="11"
              strokeLinecap="round" strokeDasharray={`${arc(hi / 100)} ${c}`} transform={rot}
              className="dial-arc" style={{ ["--len" as string]: arc(hi / 100) }} />
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone} strokeWidth="11"
              strokeLinecap="round" strokeDasharray={`${arc(score / 100)} ${c}`} transform={rot}
              className="dial-arc dial-arc-2" style={{ ["--len" as string]: arc(score / 100) }} />
          </>
        )}
      </svg>
      <div style={{ display: "grid", justifyItems: "center", gap: 1, position: "relative" }}>
        {empty ? (
          <span style={{ fontSize: 13, fontWeight: 650, color: "var(--color-ink-3)" }}>No record</span>
        ) : (
          <>
            {/* ⛔ T5 · THE DIAL'S SCORE TAKES A RUNG. `size * 0.29` is a ratio of the
                DIAL'S DIAMETER, so a 176px dial drew its figure at 51px and a
                110px dial at 31.9 — two more values on no ladder, on the one
                figure the Record is read for. */}
            <SpringNum value={score} size={rung(size * 0.29)} weight={700} display />
            {label && <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--color-ink-3)" }}>{label}</span>}
          </>
        )}
      </div>
      {sub && !empty && (
        <span className="fig" style={{ position: "absolute", bottom: 2, fontSize: 10, color: "var(--color-ink-3)" }}>{sub}</span>
      )}
      <style>{`
        /* MOTION SOURCE · the dial's arc, drawn.
           stroke-dashoffset from the arc's own length to zero — the CSS form of
           Motion's pathLength (motion://docs/react/react-svg-animation), which
           draws a path end to end without knowing how long it is. In CSS
           because the arc is server-rendered and must be whole before
           hydration: its resting dashoffset is 0, the finished arc. */
        /* ⛔ ROUND 9V · V-H1 · THE DIAL'S ARC IS THE FIGURE, AND \`backwards\`
           HELD IT AT FULL DASHOFFSET — an empty dial — for the whole of any
           delay. A stroke draw has no travel-only form, so it takes the rule's
           other half: without a fill mode the served frame carries the WHOLE
           arc and the draw runs from there. Nothing is gated on it. */
        .dial-arc { animation: dial-draw 1s cubic-bezier(.16,1,.3,1); }
        .dial-arc-2 { animation-duration: 1.15s; animation-delay: 70ms; }
      `}</style>
    </div>
  );
}

/** A split. Segments are at their true width at rest and grow in on arrival. */
export function StackBar({
  parts, height = 12, radius = "var(--r-pill)", showLegend, total,
}: {
  parts: { label: string; value: number; hue: string; display?: string }[];
  /* §SYSTEM-9 · the radius grammar. A bar is a control surface, so its default
     is the pill token rather than a raw 99 that happened to render round. */
  height?: number; radius?: number | string; showLegend?: boolean; total?: number;
}) {
  const sum = (total ?? parts.reduce((s, p) => s + p.value, 0)) || 1;
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", gap: 3, height, borderRadius: radius, overflow: "hidden", background: "var(--color-sunk)" }}>
        {parts.map((p, i) => (
          <div key={p.label + i} title={`${p.label} · ${p.value}`} className="grow-x"
            style={{
              width: `${(p.value / sum) * 100}%`, background: p.hue, borderRadius: radius,
              minWidth: p.value > 0 ? 4 : 0, ["--delay" as string]: `${Math.min(i * 50, 170)}ms`,
            }} />
        ))}
      </div>
      {showLegend && (
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          {parts.filter((p) => p.value > 0).map((p) => (
            <span key={p.label} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11.5 }}>
              <span style={{ width: 3, height: 12, borderRadius: 2, background: p.hue }} />
              <span className="ink-2">{p.label}</span>
              {/* ⛔ ROUND 9V · V-F1 · A LEGEND FIGURE IS A FIGURE. `StackBar` is
                read by the index, the ventures, the societies and the money tab,
                and its legend printed plain counts beside a bar whose segments
                were the only thing that moved. One edit, every caller. */}
            {p.display !== undefined
              ? <span className="fig" style={{ fontWeight: 600 }}>{p.display}</span>
              : <SpringNum value={p.value} size={11.5} weight={600} />}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** A deadline, and how much of its window has been spent. */
export function Deplete({ elapsed, total, overdue, height = 6, hue, over }: {
  elapsed: number; total: number; overdue?: boolean; height?: number; hue?: string;
  /** days past the deadline — drawn as an overrun beyond the track's end */
  over?: number;
}) {
  const p = Math.max(0, Math.min(1, 1 - elapsed / Math.max(1, total)));
  /* THE DRAIN. The bar warms as it empties — held, then delivered-amber under a
     quarter left, then the dispute red once the date has passed — and the last
     tenth pulses, because a deadline inside its final tenth is the only state on
     this surface that wants your eye.

     ⛔ ROUND THREE R3-11 · AND IT DREW THE REMAINDER, WHICH IS BACKWARDS.
     `width: overdue ? 100 : max(p * 100, 1.5)` meant the MOST urgent bar was
     the SHORTEST one, and under a 1.5% floor it stopped being a reading at all:
     measured on /work, NEXT UP had three days left and drew a 17px crimson fill
     in a 1 160px track. Seventeen pixels of crimson and a track filled 100% with
     the same crimson both meant "out of time", with no axis, no end labels and
     no anchor to tell them apart.

     It draws what has been SPENT. Three days left of two hundred is a bar
     almost at its end, which is what three days left looks like. The deadline
     is a 2px ink rule at the end of the track — the anchor that was missing —
     and time past it is an overrun drawn BEYOND that rule, hatched, so a job one
     day over and a job two hundred days over are visibly different things
     instead of two identical full bars. */
  const spent = Math.max(0, Math.min(1, elapsed / Math.max(1, total)));
  const hot = !overdue && p < 0.1;
  const colour = hue ?? (overdue ? "var(--color-disputed)" : p < 0.1 ? "var(--color-disputed)" : p < 0.25 ? "var(--color-delivered)" : "var(--color-held)");
  /* the overrun's share of the drawing, capped so a 1 002-day overrun does not
     squeeze the window it ran past down to nothing */
  const runOver = overdue ? Math.min(0.42, (over ?? 0) / Math.max(1, total + (over ?? 0))) : 0;
  return (
    <div style={{ display: "flex", alignItems: "stretch", gap: 0, width: "100%", height }}>
      <div style={{
        flex: `1 1 ${100 - runOver * 100}%`, minWidth: 0, height: "100%", position: "relative",
        borderRadius: "var(--r-pill)", background: "var(--color-sunk)", overflow: "hidden",
      }}>
        <div className={`grow-x${hot || overdue ? " drain-hot" : ""}`}
          style={{ height: "100%", background: colour, borderRadius: "var(--r-pill)", width: `${overdue ? 100 : Math.max(spent * 100, 2)}%` }} />
      </div>
      {/* the deadline itself — the anchor the bar never had */}
      <span aria-hidden style={{ width: 2, background: "var(--color-ink)", flex: "0 0 auto", borderRadius: 1 }} />
      {runOver > 0 && (
        <span aria-hidden className="dp-over" style={{ flex: `0 0 ${runOver * 100}%`, height: "100%", borderRadius: "0 var(--r-pill) var(--r-pill) 0" }} />
      )}
    </div>
  );
}

/** A rate. Drawn at full length at rest; the stroke draws itself on arrival. */
/* THE READOUT — every chart answers the pointer and names the value under it.
   Research: Mercury's insights chart (refero 18cf9c6a) puts a soft vertical band
   under the pointer, a ringed dot on the line at that point, and a small panel
   beside it listing each series with its value — monospaced, right-aligned, the
   decimals set smaller. The axis label for the hovered point is emphasised and
   the rest stay quiet.

   Nothing of this exists at rest. The chart is complete and correct before the
   pointer arrives; the readout is what it says when asked. */

export function Area({
  values, height = 70, hue = "var(--color-brand)", labels, flat, money, name, marks,
}: {
  /* ⛔ ROUND NINE · A NULL IS A WEEK THAT SETTLED NOTHING, NOT A WEEK AT ZERO.
     `settledSeries` used to return 0 for an empty week, so every sparkline in
     the product drew a collapse to the floor and back. It returns `null` now
     and the line BREAKS there — the same refusal this product makes in words
     everywhere else, drawn. */
  values: (number | null)[]; height?: number; hue?: string; labels?: string[]; flat?: boolean;
  /* A flag, not a formatter: a function cannot cross the server/client boundary,
     and every chart here is drawn on the server. */
  money?: boolean; name?: string;
  /* ⛔ ROUND 15 · §M7 · A DATED EVENT, PLACED ON THE WEEK IT FELL IN.
     `SPEC` Consensus §6. It is a HAIRLINE and never a band, and it carries no
     colour of its own: a shaded region behind a line is the graphic grammar of
     "this caused that", and four events cannot support that claim about
     anything. The mark says WHEN, the list under the chart says WHAT, and the
     page says in words that the two are not joined. */
  marks?: { week: number; label: string }[];
}) {
  const w = 300;
  const real = values.filter((v): v is number => v !== null);
  const max = Math.max(...real, 1), min = Math.min(...real, 0), span = max - min || 1;
  const gaps = values.length - real.length;
  const pt = (v: number, i: number): [number, number] => [
    (i / Math.max(1, values.length - 1)) * w,
    height - ((v - min) / span) * (height - 10) - 5,
  ];
  /* a gap starts a new sub-path, so the stroke lifts rather than dropping to
     the floor and climbing back out of it */
  let pen = "M";
  const line = values.map((v, i) => {
    if (v === null) { pen = "M"; return ""; }
    const [x, y] = pt(v, i);
    const seg = `${pen}${x.toFixed(1)} ${y.toFixed(1)}`;
    pen = "L";
    return seg;
  }).filter(Boolean).join(" ");
  const firstReal = values.findIndex((v) => v !== null);
  const lastReal = values.length - 1 - [...values].reverse().findIndex((v) => v !== null);
  const area = real.length
    ? `${line} L${pt(values[lastReal] as number, lastReal)[0].toFixed(1)} ${height} L${pt(values[firstReal] as number, firstReal)[0].toFixed(1)} ${height} Z`
    : "";
  const id = React.useId().replace(/:/g, "");

  /* §M10 · the rect is measured when the pointer arrives, not on every move:
     reading it per event forced a synchronous layout at pointer frequency. */
  const { ref: box, onEnter, rect } = useBoxRect<HTMLDivElement>();
  const [at, setAt] = React.useState<number | null>(null);
  const onMove = (e: React.PointerEvent) => {
    const r = rect(); if (!r) return;
    const k = Math.round(((e.clientX - r.left) / r.width) * (values.length - 1));
    setAt(Math.max(0, Math.min(values.length - 1, k)));
  };
  const fmtv = (v: number | null) => (v === null ? "nothing settled" : money ? `£${fmt(v, 0, true)}` : v.toLocaleString("en-GB"));
  const px = at === null ? 0 : (at / Math.max(1, values.length - 1)) * 100;

  return (
    <div style={{ display: "grid", gap: 6 }}>
      {/* ⛔ ROUND ELEVEN · B7 · THE READOUT STUCK, AND IT STUCK BECAUSE IT HAD
          EXACTLY ONE WAY OUT. `onPointerLeave` was the only clear. On touch the
          browser synthesises a leave when the finger lifts, so touch always
          cleared; on desktop, **release the mouse and the reading stays** —
          driven and reproduced — and if the element re-renders under a
          stationary pointer, or the pointer is captured, the leave never
          arrives at all.

          A transient reading needs every exit a pointer has: leave, up, cancel
          and blur. ⚑ One of them firing twice costs nothing — `setAt(null)`
          twice is `null`. */}
      {/* ⛔ ROUND ELEVEN · FB2 · THE INTERACTION EXISTED AND WAS UNDISCOVERABLE.
          Driven: this sparkline **does** respond to press-and-drag, and it was
          `aria-hidden`, `cursor: auto`, with **zero focusables** — so a reader
          with a mouse had no sign it did anything and a reader without one had
          no way in at all. His words are *"the charts are interactive"*, and
          an interaction nobody can find is not one.

          A cursor that says it can be scrubbed, a tab stop, arrow keys that
          step week by week, Home and End for the ends, and a live region so
          the reading is spoken as it changes. ⚑ `role="img"` with a name,
          because the picture is the content and the scrub is a way of reading
          it — not a slider setting a value. */}
      <div ref={box} onPointerEnter={onEnter} onPointerMove={onMove}
        onPointerLeave={() => setAt(null)} onPointerUp={() => setAt(null)}
        onPointerCancel={() => setAt(null)} onBlur={() => setAt(null)}
        tabIndex={0} role="img"
        aria-label={`${name ?? "series"} — ${values.length} points, arrow keys to read each one${marks?.length ? `, ${marks.length} dated events marked` : ""}`}
        onFocus={() => setAt((k) => (k === null ? values.length - 1 : k))}
        onKeyDown={(e) => {
          const last = values.length - 1;
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            setAt((k) => Math.max(0, Math.min(last, (k ?? last) + (e.key === "ArrowRight" ? 1 : -1))));
          } else if (e.key === "Home") { e.preventDefault(); setAt(0); }
          else if (e.key === "End") { e.preventDefault(); setAt(last); }
          else if (e.key === "Escape") { setAt(null); }
        }}
        style={{ position: "relative", height, touchAction: "pan-y", cursor: "col-resize", borderRadius: "var(--r-xs)" }}>
        <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" style={{ width: "100%", height, display: "block", overflow: "visible" }} aria-hidden>
          <defs>
            <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={hue} stopOpacity="0.26" />
              <stop offset="100%" stopColor={hue} stopOpacity="0" />
            </linearGradient>
          </defs>
          {!flat && <path d={area} fill={`url(#g${id})`} className="area-fill" />}
          <path d={line} fill="none" stroke={hue} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"
            vectorEffect="non-scaling-stroke" pathLength={1} />
          {marks?.map((m, i) => {
            const x = (m.week / Math.max(1, values.length - 1)) * w;
            return (
              <g key={`${m.week}-${i}`}>
                <line x1={x} x2={x} y1={0} y2={height} stroke="var(--color-ink-4)" strokeWidth="1"
                  strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
                {/* ⛔ A CAP, NOT A DOT. The chart's svg is `preserveAspectRatio="none"`
                    over a 300-wide viewBox rendered at four times that, so a
                    `<circle>` comes out as a grey OVAL — seen on the rendered
                    page, invisible in the source. A stroked segment with
                    `non-scaling-stroke` keeps its weight through the stretch. */}
                <line x1={x} x2={x} y1={0} y2={7} stroke="var(--color-ink-3)" strokeWidth="3"
                  vectorEffect="non-scaling-stroke" strokeLinecap="round" />
              </g>
            );
          })}
        </svg>
        {at !== null && (
          <>
            <span aria-hidden style={{
              position: "absolute", top: 0, bottom: 0, left: `${px}%`, width: 1,
              background: "currentColor", opacity: 0.3, pointerEvents: "none",
            }} />
            {values[at] !== null && (
              <span aria-hidden style={{
                position: "absolute", left: `${px}%`, top: `${((height - (((values[at] as number) - min) / span) * (height - 10) - 5) / height) * 100}%`,
                width: 9, height: 9, borderRadius: "var(--r-pill)", background: hue,
                outline: "2.5px solid var(--color-paper)", transform: "translate(-50%,-50%)", pointerEvents: "none",
              }} />
            )}
            <span style={{
              position: "absolute", left: `${px}%`, bottom: "calc(100% + 8px)",
              transform: px > 70 ? "translateX(-100%)" : px < 30 ? "none" : "translateX(-50%)",
              background: "var(--color-ink)", color: "var(--color-paper)",
              padding: "7px 11px", borderRadius: 10, whiteSpace: "nowrap", pointerEvents: "none", zIndex: 3,
              display: "grid", gap: 1, justifyItems: px > 70 ? "end" : "start",
            }}>
              <span className="fig" style={{ fontSize: 13, fontWeight: 700 }}>{fmtv(values[at])}</span>
              {(labels?.[at] || name) && (
                <span style={{ fontSize: 10, color: "var(--color-oink-3)" }}>{labels?.[at] ?? name}</span>
              )}
            </span>
          </>
        )}
      </div>
      {/* ⛔ FB2 · the reading is SPOKEN as it changes. A scrub that only draws
          is a scrub only one kind of reader can use, and the whole complaint
          is that this interaction was hidden. */}
      <span aria-live="polite" className="sr-only">
        {at === null ? "" : `${labels?.[at] ?? `point ${at + 1}`}: ${fmtv(values[at])}`}
      </span>
      {/* ⛔ ROUND THREE NEW-8 · THE CHART'S REFUSAL EXISTED ONLY UNDER THE
          POINTER, AND SO DID ITS SCALE. At rest the SVG contained ZERO <text>
          nodes: a reader saw a line with an unexplained gap in it, no y scale at
          all, and values running £6.1k to £68.1k with neither bound stated
          anywhere on the page. SYSTEM-9 §⑤4 — a refusal states what is missing —
          and standing rule 1 — complete at rest. A refusal that only appears on
          hover is a refusal the page has not made, and a scale that only appears
          on hover is a chart you cannot read.
          Both bounds, and the gap counted, in words, before anything is
          touched. */}
      {(labels || real.length > 0) && (
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
          <span className="fig ink-3" style={{ fontSize: 10 }}>
            {labels?.[0]}
            {/* the REAL low, not the plot's baseline. `min` is forced to 0 so a
                money chart sits on zero, and printing that as "low £0" would say
                a week settled nothing — which is precisely the claim the null
                break exists to avoid making. */}
            {real.length > 0 && <> · low {fmtv(Math.min(...real))}</>}
          </span>
          {gaps > 0 && (
            <span className="ink-3" style={{ fontSize: 10 }}>
              {gaps} {gaps === 1 ? "week" : "weeks"} settled nothing — the line breaks rather than drawing a zero
            </span>
          )}
          <span className="fig ink-3" style={{ fontSize: 10 }}>
            {real.length > 0 && <>high {fmtv(max)} · </>}
            {labels?.[labels.length - 1]}
          </span>
        </div>
      )}
      <style>{`
        /* ⛔ ROUND THREE · THE LINE NO LONGER DRAWS ITSELF FROM NOTHING.
           \`draw-line\` with a \`backwards\` fill and \`stroke-dasharray: 1\` paints
           the FROM keyframe — an empty path — for the whole delay and the whole
           approach, so the chart on the founder's index had no line at all on
           the first painted frame. A chart is a figure. The line is complete at
           rest and the FILL under it arrives, which is the half of the gesture
           that hides nothing.

           ⛔ ROUND 9V · AND THE FILL'S OWN ANIMATION IS GONE TOO, BECAUSE IT WAS
           THE SAME FAULT ONE LAYER DOWN. It named \`fade\` — an opacity-only
           keyframe — under a \`both\` fill, so a chart's shaded area was invisible
           at rest for 120ms + 340ms. When V-H1 deleted \`fade\` this line became
           an animation naming a keyframe that does not exist, which fails in
           total silence: the browser simply does not animate and says nothing.
           ⚑ That silence is why \`scripts/vars.mjs\` now checks animation names
           the same way it checks custom properties. An area fill is part of the
           figure and it is present. */
      `}</style>
    </div>
  );
}

/** A count split by kind. Columns stand at their true height at rest. */
/* ─── ROUND ELEVEN · FB2 · A CHART IS A NAVIGABLE DIMENSION OR IT IS A PICTURE

   ⛔ HIS WORDS: *"the charts are interactive."* Driven on the index: the
   twelve-bar "Open work by field" had **no title, no aria-label, no href and
   no tabindex on any bar** — and **the same twelve field codes ARE links on
   the Market.** The index draws a dimension the product already navigates, as
   a dead picture, three inches from a nav that would take you there.

   An `href` per item makes the column a door and a tab stop. ⚑ The readout
   follows FOCUS as well as the pointer, because a bar you can tab to and
   cannot read is worse than one you cannot tab to at all — and every column
   carries an `aria-label` whether or not it links, because the figure was
   unreadable to a screen reader either way. */
export function Columns({
  items, height = 110, showValues, what,
}: { items: { label: string; value: number; hue: string; display?: string; href?: string }[];
  height?: number; showValues?: boolean;
  /** what one bar counts, for the label a screen reader is given */
  what?: string }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  const [at, setAt] = React.useState<number | null>(null);
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))`, gap: 8 }}
      onPointerLeave={() => setAt(null)}>
      {items.map((it, i) => {
        const lit = at === i;
        const dim = at !== null && !lit;
        const named = `${it.label}${what ? ` — ${it.display ?? it.value} ${what}` : `: ${it.display ?? it.value}`}`;
        const col = { display: "flex", flexDirection: "column" as const, gap: 6, position: "relative" as const };
        const hand = { onPointerEnter: () => setAt(i), onFocus: () => setAt(i), onBlur: () => setAt(null) };
        const body = (
          <>
          {showValues && <span className="fig ink-2" style={{ fontSize: 11.5, textAlign: "center" }}>{it.display ?? it.value}</span>}
          <div style={{ height, display: "flex", alignItems: "flex-end", position: "relative" }}>
            {/* the readout: the value under the pointer, named */}
            {lit && (
              <span style={{
                position: "absolute", left: "50%", bottom: "calc(100% + 6px)", transform: "translateX(-50%)",
                background: "var(--color-ink)", color: "var(--color-paper)", padding: "6px 10px", borderRadius: "var(--r-xs)",
                whiteSpace: "nowrap", zIndex: 3, pointerEvents: "none", display: "grid", gap: 1, justifyItems: "center",
              }}>
                <span className="fig" style={{ fontSize: 13, fontWeight: 700 }}>{it.display ?? it.value.toLocaleString("en-GB")}</span>
                <span style={{ fontSize: 10, color: "var(--color-oink-3)" }}>{it.label}</span>
              </span>
            )}
            <div className="grow-y"
              style={{
                background: it.hue, borderRadius: "var(--r-xs)", width: "100%", minHeight: 4,
                height: `${Math.max(3, (it.value / max) * 100)}%`,
                ["--delay" as string]: `${Math.min(i * 45, 180)}ms`,
                filter: dim ? "saturate(.5) brightness(1.08)" : undefined,
                transition: "filter var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
              }} />
          </div>
          <span style={{ fontSize: 10, fontWeight: lit ? 700 : 600, textAlign: "center", color: lit ? "var(--color-ink)" : "var(--color-ink-3)", transition: "color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)" }}>{it.label}</span>
        </>
        );
        return it.href
          ? <Link key={it.label + i} href={it.href} aria-label={named} style={col} {...hand}>{body}</Link>
          : <div key={it.label + i} aria-label={named} style={col} {...hand}>{body}</div>;
      })}
    </div>
  );
}

/* ── Arrival wrappers. CSS-driven: no inline opacity, no observer. ───────── */

export function Reveal({
  children, delay = 0, y = 14, className, style,
}: { children: React.ReactNode; delay?: number; y?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`arrive${className ? ` ${className}` : ""}`}
      style={{ ["--delay" as string]: `${Math.min(delay * 1000, 180)}ms`, ["--rise" as string]: `${y}px`, ...style }}>
      {children}
    </div>
  );
}

export function Stagger({ children, gap = 0.04, className, style }: { children: React.ReactNode; gap?: number; className?: string; style?: React.CSSProperties }) {
  /* The step is applied by the children; the parent only carries the layout. */
  return (
    <div className={className} style={style} data-stagger={gap}>
      {React.Children.map(children, (c, i) =>
        React.isValidElement(c)
          ? React.cloneElement(c as React.ReactElement<{ style?: React.CSSProperties }>, {
              style: { ...((c as React.ReactElement<{ style?: React.CSSProperties }>).props.style ?? {}), ["--delay" as string]: `${Math.min(i * gap * 1000, 170)}ms` },
            })
          : c)}
    </div>
  );
}

export function StaggerItem({ children, className, style, y = 12 }: { children: React.ReactNode; className?: string; style?: React.CSSProperties; y?: number }) {
  return (
    <div className={`arrive${className ? ` ${className}` : ""}`} style={{ ["--rise" as string]: `${y}px`, ...style }}>
      {children}
    </div>
  );
}

/** Motion's spring, exported so interaction code shares one feel. */
export const SPRING = UI_SPRING;
