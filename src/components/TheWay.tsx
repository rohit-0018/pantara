"use client";
import * as React from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, useMotionValueEvent, useSpring, type MotionValue } from "motion/react";
import { wayTo } from "@/lib/way";

/* ─── ROUND 13 · §② D2 + D4 · THE WAY A JOB TRAVELS, DRAWN AND SCROLL-DRIVEN ──

   ⛔ WHAT THIS REPLACED, AND THE SUBTRACTION IS THE POINT (F3).
   The door carried the same argument THREE times: a 125vh `Statement` that
   retyped one sentence word by word, EIGHT bordered cards headed "8 states, and
   no others", and FOUR more bordered cards headed "The refusals are the
   product". Twelve boxes and about 260 words to say one thing a stranger can
   watch happen in four seconds. This is one object. The cards are gone.

   MOTION SOURCE · TWO Motion examples, composed, and both are properties this
   product had used ZERO times:

   ① motion://examples/react/motion-path (MotionScore B) — an element travelling
      a path with CSS `offsetPath` + animated `offsetDistance`:

          const box = { offsetPath: `path("M 239 17 C …")` }
          <motion.div style={box}
            initial={{ offsetDistance: "0%" }} animate={{ offsetDistance: "100%" }} />

      Taken, with one change: `offsetDistance` is bound to `scrollYProgress`
      rather than to a clock, so the job does not travel on its own — YOU move
      it. `BRIEF-13.md` D2 asks for a scroll-linked hero sequence and this is
      the sequence: the reader drags a real job through its five states.

   ② motion://examples/react/path-drawing (MotionScore C) — `pathLength` from 0
      to 1 on a `motion.path`. Also bound to scroll, so the route paints itself
      in behind the job as it goes.

   ⛔ AND THE AT-REST CORRECTION, WHICH IS STANDING RULE 1 AND WAS THE FIRST
   THING THIS GOT WRONG. A path at `pathLength: 0` is a line that has not been
   drawn — which is `opacity: 0` wearing a different property, exactly the fault
   `BRIEF-9V` spent a round rooting out. So there are TWO paths: a hairline in
   the page's own line colour that is ALWAYS fully drawn, and a brand-coloured
   one over it whose `pathLength` scrubs. At rest the route is complete and
   every station is legible; scrolling PAINTS it rather than switching it on.
   The same rule decides the copy: the scene line is real text swapped by state,
   not three stacked copies with two of them faded out.

   AMPLITUDE, declared and measured (F2) · the job travels the full length of a
   980-unit path — about 1,050px at 1440 — across 300vh of scroll, and the
   painted route follows it. It affects the whole sticky viewport. That is the
   answer to two entrance fades on a 5,699px page.

   REFERO · composition from Faire Market (screen b799a06e, image opened): a
   full-bleed band of one saturated ground, a single large claim in it, and the
   detail underneath as plain text rather than as cards. The band is Pantara's
   own `--r-room` and one of the twelve domain hues, per SYSTEM-9's grammar. */

/* ⛔ TWO STEPS OF THE HUE, AND `npm run contrast` IS WHY. The scene label used
   the state's SOLID on the band's tinted room and measured 4.29:1 at 13px
   against a 4.5 floor — "solid fills, deep writes" is a rule this codebase has
   written down three times and reached past a fourth. The dot is a FILL and
   keeps the solid; the word is INK and takes the deep. */
type Station = { id: string; label: string; hue: string; ink: string; line: string };

const PATH =
  "M 40 250 C 190 250 170 70 330 70 C 490 70 470 250 630 250 C 760 250 780 96 900 96 C 950 96 975 120 990 140";

/* ⛔ AND A SECOND ROUTE, BECAUSE ONE PATH CANNOT SERVE BOTH WIDTHS. Measured at
   390: a 1030×300 viewBox in a 358px box renders 104px tall, which puts five
   16px mono labels inside a hundred pixels of height — unreadable, and the
   whole sequence with it. The composition turns ninety degrees instead of
   shrinking: the job descends a vertical S and the labels sit beside it, which
   is the shape a phone actually has. Both are in the DOM and CSS shows one, so
   there is no post-hydration reflow and no JavaScript branch to get wrong. */
const PATH_NARROW =
  "M 60 30 C 60 130 210 150 210 250 C 210 350 60 370 60 470 C 60 570 210 590 210 690 C 210 750 170 770 140 790";

/* one route, drawn twice at two aspect ratios. Each asks its own path where
   the stations are — `getPointAtLength` is the only honest way to put a dot ON
   a curve — and both are scrubbed by the same two motion values. */
function Route({
  d, viewBox, stations, at, pathLength, offsetDistance, className, labelSide,
}: {
  d: string; viewBox: string; stations: Station[]; at: number;
  pathLength: MotionValue<number>; offsetDistance: MotionValue<string>;
  className: string; labelSide: "alternate" | "right";
}) {
  const pathRef = React.useRef<SVGPathElement>(null);
  const [pts, setPts] = React.useState<{ x: number; y: number }[]>([]);
  React.useEffect(() => {
    const el = pathRef.current;
    if (!el) return;
    const L = el.getTotalLength();
    setPts(stations.map((_, i) => {
      const q = el.getPointAtLength((i / (stations.length - 1)) * L);
      return { x: q.x, y: q.y };
    }));
  }, [stations, d]);

  return (
    <svg className={className} viewBox={viewBox}
      /* ⛔ NO `display` IN THE INLINE STYLE. It had `display: "block"` here and
         an inline style beats a stylesheet, so `.way-narrow { display: none }`
         lost and BOTH routes painted at 1440 — a vertical path 820 units tall
         drawn straight through the section below it. Caught on the rendered
         page, not in the markup. The class owns `display` now. */
      style={{ width: "100%", height: "auto", overflow: "visible" }}
      role="img" aria-label={`A job travels five states: ${stations.map((x) => x.label).join(", ")}.`}>
      {/* the route, always drawn — this is the at-rest state and it is complete
          before anything scrolls */}
      <path ref={pathRef} d={d} fill="none" stroke="var(--color-line)" strokeWidth={3} strokeLinecap="round" />
      {/* and the route PAINTED, scrubbed by the reader */}
      <motion.path d={d} fill="none" stroke="var(--color-brand)" strokeWidth={3}
        strokeLinecap="round" style={{ pathLength }} />
      {pts.map((q, i) => (
        <g key={stations[i].id}>
          <circle cx={q.x} cy={q.y} r={i <= at ? 12 : 7}
            fill={i <= at ? stations[i].hue : "var(--color-paper)"}
            stroke={i <= at ? stations[i].hue : "var(--color-line)"} strokeWidth={3}
            style={{ transition: "r .3s ease, fill .3s ease, stroke .3s ease" }} />
          <text
            x={labelSide === "right" ? q.x + 26 : q.x}
            y={labelSide === "right" ? q.y + 7 : q.y + (i % 2 ? 38 : -26)}
            textAnchor={labelSide === "right" ? "start" : "middle"}
            style={{ fontFamily: "var(--font-mono)", fontSize: 20, fontWeight: 700, fill: i <= at ? "var(--color-ink)" : "var(--color-ink-3)" }}>
            {stations[i].label}
          </text>
        </g>
      ))}
      {/* ⛔ THE JOB ITSELF, AND IT IS INSIDE THE SVG — WHICH THE FIRST BUILD GOT
          WRONG. The source example puts the travelling box in a DIV over the
          drawing, because its path is in CSS pixels. Ours is a viewBox scaled to
          the container, so a DIV carrying the same `d` travelled a path a third
          the size and floated off in the corner. A `rect` inside the SVG shares
          the user-unit space the path is written in, so `offsetPath` lands on
          the line at every width. `transformBox: fill-box` is what makes the
          offset origin the rect's own box rather than the SVG's. */}
      <motion.rect
        width={22} height={22} rx={6}
        fill={at >= 3 ? "var(--color-verified)" : "var(--color-brand)"}
        style={{
          offsetPath: `path("${d}")`,
          offsetRotate: "0deg",
          offsetDistance,
          transformBox: "fill-box",
          translate: "-11px -11px",
          transition: "fill .34s ease",
        }}
      />
    </svg>
  );
}

export function TheWay({ stations, refusals, signedIn }: {
  stations: Station[];
  refusals: [string, string][];
  signedIn: boolean;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const pathRef = React.useRef<SVGPathElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  /* ⛔ the raw scroll value is jittery on a trackpad and a job that stutters
     along a path reads as broken rather than as scrubbed. A light spring on the
     progress, not on the transform — `motion.theme.ts` tunes the product's
     feel, and this is the `gentle` token's physics. */
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 20, restDelta: 0.0005 });

  const offsetDistance = useTransform(p, [0.04, 0.92], ["0%", "100%"]);
  const pathLength = useTransform(p, [0.04, 0.92], [0, 1]);

  /* which station the job has reached — real state, so the copy under it is
     text a screen reader and the served HTML both have */
  const [at, setAt] = React.useState(0);
  useMotionValueEvent(p, "change", (v) => {
    const i = Math.min(stations.length - 1, Math.max(0, Math.floor(((v - 0.04) / 0.88) * stations.length)));
    if (i !== at) setAt(i);
  });

  const here = stations[at] ?? stations[0];

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div style={{ height: "300vh" }}>
      <div style={{ position: "sticky", top: 0, height: "100vh", display: "grid", alignContent: "center", padding: "0 clamp(20px, 3.4vw, 54px)" }}>
        <div style={{ maxWidth: 1400, margin: "0 auto", width: "100%", display: "grid", gap: "clamp(14px, 2.2vw, 30px)" }}>

          {/* ⛔ THE HEAD IS TWO COLUMNS AND THE FIRST BUILD'S WAS ONE. Stacked,
              the kicker, a three-line display heading, a 340px path and the
              scene line came to 1,040px inside a panel pinned to a 900px
              viewport, and the sentence the whole sequence exists to deliver
              was the part off the bottom. Measured at 1440×900 and rebuilt. */}
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.05fr)", gap: "clamp(18px, 3vw, 54px)", alignItems: "end" }}
               className="way-head">
            <div style={{ display: "grid", gap: 8 }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                Scroll it through
              </span>
              <h2 className="display" style={{ fontSize: "clamp(26px, 3.6vw, 50px)", letterSpacing: "-0.035em", lineHeight: 1, maxWidth: "11ch" }}>
                One job, end to finish
              </h2>
            </div>

            {/* one line, and it is REAL TEXT that changes — not three copies
                with two of them hidden. The served HTML carries the first
                state's sentence, whole. */}
            <div style={{ display: "grid", gap: 6, minHeight: 104, alignContent: "end" }}>
              <span className="fig" style={{ fontSize: 13, fontWeight: 700, color: here.ink }}>{here.label}</span>
              <p style={{ fontSize: "clamp(18px, 2.1vw, 30px)", lineHeight: 1.22, letterSpacing: "-0.015em", maxWidth: "20ch" }}>{here.line}</p>
              <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                It can also end without settling — disputed, expired, returned. A lifecycle with its failures removed is a brochure.
              </span>
            </div>
          </div>

          <div style={{ position: "relative", width: "100%" }}>
            <Route className="way-wide" d={PATH} viewBox="0 0 1030 300" stations={stations} at={at}
              pathLength={pathLength} offsetDistance={offsetDistance} labelSide="alternate" />
            <Route className="way-narrow" d={PATH_NARROW} viewBox="0 0 430 820" stations={stations} at={at}
              pathLength={pathLength} offsetDistance={offsetDistance} labelSide="right" />
          </div>
        </div>
      </div>
      </div>
      {/* ⛔ THE FOUR REFUSALS SIT AFTER THE STAGE, AND BOTH EARLIER PLACES
          WERE WRONG. Inside the sticky panel they pushed the path off a 900px
          screen — a pinned panel has exactly one viewport and everything in it
          competes for the same height. Absolutely positioned at the foot of the
          300vh stage they landed ON TOP of the panel's last frame, which is
          only visible at 390 where the panel is tall relative to the stage.
          Caught on the rendered page at 390, which is standing rule 2 and the
          reason it exists. They are in normal flow, after the stage. */}
      <div style={{ padding: "clamp(28px, 4vw, 54px) clamp(20px, 3.4vw, 54px) clamp(34px, 4vw, 54px)" }}>
        <div style={{ maxWidth: 1400, margin: "0 auto" }}>
          {/* the four refusals, as four LINES. They were four bordered cards
              with a coloured square each and a paragraph inside; a refusal is a
              sentence and it does not need a box to be one. */}
          {/* two columns above 1100, because four refusals stacked in a 74ch
              measure left half the band empty and a band that is half empty
              reads as a band with something missing from it */}
          <ul className="way-refusals">
            {refusals.map(([t, d]) => (
              <li key={t} className="way-refusal">
                <b>{t}</b>
                <span>{d}</span>
              </li>
            ))}
            <li style={{ paddingTop: 6 }}>
              <Link href={wayTo("/trust", signedIn)} style={{ fontSize: 13, fontWeight: 650 }}>What else it will not do →</Link>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
