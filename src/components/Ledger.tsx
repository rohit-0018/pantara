"use client";
import * as React from "react";
import { Dial } from "./draw";
import type { StandingStep } from "@/lib/standing";

/* ─── ROUND 9V · V-F3 · THE LEDGER — My Record's signature moment ─────────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. The door draws a dial reading **92** with
   "84–98 at 90%" under it and the sentence *"the wide arc is the credible
   interval"*. Every input to that figure was already on disk and none of it was
   drawn: `standingOf(handle).events` is the append-only log the posterior is
   computed from, and `betaQuantile` gives the interval at any prefix of it.

   So the log is replayed. **A standing being EARNED** — the score moving as
   work is accepted or handed back, and the honest half, the 90% interval,
   starting enormous on a Beta(2,2) prior with no evidence and narrowing every
   time somebody accepts something. Measured on this record: the first accepted
   delivery reads **60, and the interval is 25–90**. The thirty-third reads
   **92, 84–98**. The figure moved thirty-two points; **the interval closed by
   fifty-one**, and the second number is the one that says whether to trust the
   first.

   ⚑ THE AXIS IS EVIDENCE AND NOT TIME, which is the decision that makes this a
   different object from the Market's field bar and My Work's deadline lane
   rather than a third horizontal strip. One step is one accepted or refused
   delivery. Two jobs a year apart are adjacent here because what the posterior
   knows changed twice, not because fifty-two weeks passed — and a record that
   spaced them by date would draw a flat line through a quiet year and call it
   evidence.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION: a delivery being
   accepted, or handed back. **The one handed back is drawn as a mark**, because
   on a record whose whole claim is that it is honest, the single failure in
   thirty-three events is the point a reader is actually looking for. Empty log,
   no chart — and the dial already says "no record yet".

   MOTION SOURCES:
   · the dial's figure and its two bounds — Motion+'s `AnimateNumber` through
     this product's `SpringNum`, inside `Dial`, motion://docs/react/
     react-animate-number: scrubbing moves the score and both ends of the
     interval as springs, so the NARROWING is something you watch happen rather
     than a pair of numbers being replaced.
   · the step marker and the band's edge — the product's own `ui` token from
     `motion.theme.ts`, in `globals.css`, so a scrub feels like every other
     state change in Pantara.

   ⛔ AT REST IT IS THE WHOLE RECORD, ENDING WHERE THE DIAL ALREADY POINTS. The
   band, the line and the mark are all in the served HTML at their true values,
   and the selected step is the LAST one — so the dial reads exactly what it
   read before this object existed, and nothing about the page depends on a
   pointer ever arriving.                                                       */

const H = 118, PAD = 6;

/* ─── ROUND 13 · §④ · THE WALL WINDS THE DIAL ────────────────────────────────

   ⛔ INVENTED, and it is the answer to a measurement rather than to a taste.
   `/record` is 6,021px tall and `npm run measure` reported movedOnScroll ZERO —
   nothing on the member's own profile changes between the top of the page and
   the bottom of it. That is what he meant by *"some tabs which are in-between
   the main tabs, like profile, are dead."*

   The dial already scrubbed on POINTER and its own comment said what that was
   for: "scrubbing it moves the dial to what the record said at that point". But
   the history it scrubs and the wall that history is MADE OF are two thousand
   pixels apart, so nobody ever put the two together. Now the wall drives it:
   descend the list of accepted deliveries and the dial winds back to the
   standing this member had when that delivery landed. The scroll is not
   decorating the page — it IS the query.

   MOTION SOURCE · `useScroll` + `useMotionValueEvent`,
   motion://docs/react/react-scroll-animations and
   motion://docs/react/react-use-motion-value-event. The range is measured from
   the target element rather than from the viewport, and re-measured on resize,
   because a wall of 32 rows is a different length on every screen.

   AMPLITUDE, declared and measured (F2) · the dial's arc sweeps its full range
   and its figure counts through every step in the log — for this member, 60 to
   92 across ~2,400px of wall. Nothing is hidden and nothing fades.

   ⛔ AT REST the selected step is the LAST one, which is what the dial has
   always shown, and the pointer still wins: hovering the log scrubs it by hand
   and leaving hands it back to the scroll. A surface whose figure depends on
   scroll would be a figure displaying an animation start value, which is
   standing rule 1 — so the scroll only takes over once the wall is ON SCREEN,
   and above that the dial reads today's number. */
export function Ledger({ steps, tone, label, sub, empty, scrollTarget }: {
  steps: StandingStep[];
  tone: string;
  label: string;
  /** the resting caption under the dial, from the server */
  sub: string;
  empty: boolean;
  /** CSS selector for the element whose scroll winds the history back. */
  scrollTarget?: string;
}) {
  const [at, setAt] = React.useState(steps.length - 1);
  const box = React.useRef<HTMLDivElement>(null);
  /* the pointer always wins; leaving the log hands it back to the scroll */
  const byHand = React.useRef(false);

  React.useEffect(() => {
    if (!scrollTarget || steps.length < 2) return;
    const el = document.querySelector<HTMLElement>(scrollTarget);
    if (!el) return;
    let top = 0, height = 1;
    const measure = () => {
      const r = el.getBoundingClientRect();
      top = r.top + window.scrollY;
      height = Math.max(1, r.height);
    };
    const onScroll = () => {
      if (byHand.current) return;
      /* 0 when the wall's first row reaches the middle of the screen, 1 when
         its last row does — measured off the element, never off the viewport,
         because a wall of 32 rows is a different length on every screen */
      const mid = window.scrollY + window.innerHeight * 0.5;
      const p = (mid - top) / height;
      if (p < 0) { setAt(steps.length - 1); return; }
      const i = Math.round(Math.min(1, p) * (steps.length - 1));
      setAt(Math.min(steps.length - 1, Math.max(0, i)));
    };
    measure(); onScroll();
    const ro = new ResizeObserver(() => { measure(); onScroll(); });
    ro.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, [scrollTarget, steps.length]);

  if (!steps.length || empty) {
    return <Dial score={0} lo={0} hi={0} size={176} tone={tone} label={label} sub={sub} empty />;
  }

  const n = steps.length;
  const sel = steps[Math.min(Math.max(at, 0), n - 1)];
  /* ⛔ 2…98 AND NOT 0…100: the last step's mark is a CIRCLE and a circle drawn
     on the viewBox's own edge is half a circle. Two units of air at each end. */
  const x = (i: number) => (n === 1 ? 50 : 2 + (i / (n - 1)) * 96);
  const y = (v: number) => PAD + (1 - v / 100) * (H - PAD * 2);

  const band =
    steps.map((s, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(2)},${y(s.hi).toFixed(1)}`).join(" ") +
    " " +
    [...steps].reverse().map((s, k) => `L${x(n - 1 - k).toFixed(2)},${y(s.lo).toFixed(1)}`).join(" ") +
    " Z";
  const line = steps.map((s, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(2)},${y(s.score).toFixed(1)}`).join(" ");

  const pick = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    setAt(Math.round(f * (n - 1)));
  };

  return (
    <div className="lg" style={{ ["--lg-hue" as string]: tone }}>
      <Dial score={sel.score} lo={sel.lo} hi={sel.hi} size={176} tone={tone} label={label}
        sub={at === n - 1 ? sub : `${sel.lo}–${sel.hi} at 90%`} />

      <div ref={box} className="lg-chart"
        onPointerMove={(e) => { byHand.current = true; pick(e.clientX); }}
        onPointerLeave={() => { byHand.current = false; setAt(n - 1); window.dispatchEvent(new Event("scroll")); }}>
        <svg viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" aria-hidden className="lg-svg">
          <path d={band} className="lg-band" />
          <path d={line} className="lg-line" vectorEffect="non-scaling-stroke" />
          {/* ⛔ THE STEP LINE IS DRAWN ONLY WHILE SCRUBBING. At rest it sits on
              the last step, which is the right-hand edge, and a full-height rule
              down the edge of a chart does not read as "you are here" — it reads
              as the chart's own border, which is what the rendered page showed.
              At rest the position is marked by the point itself. */}
          {at < n - 1 && (
            <line x1={x(at)} x2={x(at)} y1={PAD} y2={H - PAD} className="lg-at" vectorEffect="non-scaling-stroke" />
          )}
        </svg>

        {/* ⛔ THE MARKS ARE HTML AND NOT SVG CIRCLES, BECAUSE THE CHART IS
            `preserveAspectRatio="none"`. A viewBox stretched to the box's width
            stretches everything drawn in it: the one handed-back delivery — the
            single point on this chart a reader is actually hunting for — came
            out as an ellipse. A stroke can opt out with `vector-effect`; a shape
            cannot. So the paths stay in the SVG and the marks sit on top of it
            in their own coordinates, round at every width. */}
        {steps.map((s, i) => s.kind !== "completion" && (
          <span key={i} className="lg-fail" title="Handed back"
            style={{ left: `${x(i)}%`, top: `${((y(s.score) / H) * 100).toFixed(2)}%` }} />
        ))}
        {at === n - 1 && (
          <span className="lg-now" style={{ left: `${x(n - 1)}%`, top: `${((y(steps[n - 1].score) / H) * 100).toFixed(2)}%` }} />
        )}

        {/* ⛔ EVERY STEP IS A FOCUS STOP AND NOT ONLY A PIXEL COLUMN. A scrub
            that exists only under a pointer is invisible to the person reading
            this at 390, which is how this product is read (V-D2). The buttons
            are transparent and full height; the drawing is the SVG. */}
        <div className="lg-stops">
          {steps.map((s, i) => (
            <button key={i} type="button" onFocus={() => setAt(i)} onClick={() => setAt(i)}
              aria-label={`After ${s.delivered} accepted ${s.delivered === 1 ? "delivery" : "deliveries"}: standing ${s.score}, between ${s.lo} and ${s.hi}`} />
          ))}
        </div>
      </div>

      <span className="lg-read">
        {at === n - 1 ? (
          /* ⛔ ROUND 10 · §AO1 · twenty-one words for a chart whose own axis
             already says "87–96 at 90%" two lines above it. The first sentence
             is what the drawing IS; the second is what the BAND is, and only
             the band needs saying because only the band is unusual. */
          <><b>The band is what was not yet known</b> — it closes as people accept the work.</>
        ) : (
          /* ⛔ THE FAILURE READS THE OTHER WAY ROUND, AND THE FIRST VERSION
             BURIED IT. "After 24 accepted deliveries … — this is the one that
             was handed back" is true and confusing: `delivered` does not
             increase on a failure, so the sentence opened on a count the event
             did not change. The event leads; the count is context. */
          sel.kind !== "completion" ? (
            <>
              <b>This one was handed back.</b> With <b>{sel.delivered}</b> accepted
              {" "}{sel.delivered === 1 ? "delivery" : "deliveries"} behind it the standing was <b>{sel.score}</b>,
              and could honestly have been anywhere from <b>{sel.lo}</b> to <b>{sel.hi}</b>.
            </>
          ) : (
            <>
              After <b>{sel.delivered}</b> accepted {sel.delivered === 1 ? "delivery" : "deliveries"}, the standing was
              {" "}<b>{sel.score}</b> and could honestly have been anywhere from <b>{sel.lo}</b> to <b>{sel.hi}</b>.
            </>
          )
        )}
      </span>
    </div>
  );
}
