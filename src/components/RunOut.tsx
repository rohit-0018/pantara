"use client";
import * as React from "react";
import Link from "next/link";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { usePointerPosition } from "motion-plus/react";
import { SpringNum, Deplete } from "./draw";
import { StateMark, DomainMark, Money } from "./prim";
import { useMotionUITheme } from "./motion-ui/ui-theme";
import type { Brick } from "@/lib/types";

/* ─── ROUND 9V · V-F3 · THE RUN-OUT — My Work's signature moment ──────────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. This tab's headline asks **"Which one bites
   first"** and the door answered it with ONE card. Twenty-seven jobs are open,
   three of them are already past their deadline by 140, 233 and 250 days, and
   the door showed the nearest one and said nothing about the shape of the other
   twenty-six. A question in the headline and a single answer under it is not an
   answer; it is an assertion with one example attached.

   THE RUN-OUT is every job you hold on one axis of time. **Now** is a hard rule
   down the middle. What is behind it has already bitten. What is ahead of it is
   placed by when it will. Each mark is its field's own hue — the twelve hues
   this product has carried since round one — and each is a door into the job.

   ⛔ AND THE AXIS IS SYMMETRIC-LOG, WHICH IS THE ONE REAL DESIGN DECISION IN
   THE OBJECT. Measured off the record: this member's deadlines run from 250
   days OVERDUE to years out. On a linear axis the three overdue jobs and the
   next fortnight — the whole of what a person can actually act on — collapse
   into about four pixels at the left, and the object becomes a picture of the
   far future, which is the part nobody can do anything about. `sign * log1p
   (|days|)` gives the next week as much room as the next year, which is how a
   person actually weighs them.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION. The event is a
   deadline passing. Tick a job and its mark leaves the lane; let one run out
   and its mark crosses to the wrong side of the rule. Hold nothing and the lane
   says so rather than drawing an empty axis.

   MOTION SOURCES, all resolved through the MCP and read in full:

   · the readout that follows the pointer — Motion+'s `usePointerPosition`,
     motion://docs/react/react-use-pointer-position, through a `useSpring` so
     the marker trails the hand rather than snapping to it.
     ⛔ IT IS AN ENHANCEMENT AND NEVER THE MECHANISM. V-D2's rule is that a
     pointer-only affordance is invisible to the person reading this at 390 —
     which is how this product is read. **Every mark is a link and a focus
     stop**, so the lane is fully usable by tap and by keyboard, and the pointer
     readout is the thing that makes it fast on a desktop rather than the thing
     that makes it work.
   · the mark that is selected — Motion's `layoutId`/shared-layout ring,
     motion://examples/react/shared-layout-animation (MotionScore S): one ring
     that TRAVELS between marks instead of twenty-seven rings fading in and out.
   · the figures — Motion+'s `AnimateNumber` through `SpringNum`, so the days
     figure under the lane rolls from job to job as you sweep rather than being
     replaced. That is the whole reason a sweep is worth making: **the numbers
     are comparable because you watched them change.**

   ⛔ AT REST IT IS ANSWERED. The lane renders every mark in the served HTML and
   the readout carries the job that bites first — which is exactly what the door
   said before this object existed, so the page loses nothing if JavaScript
   never runs and gains twenty-six answers if it does.                          */

type Job = {
  code: string; title: string; domain: string; hue: string; state: Brick["state"];
  gbp: number; days: number; overdue: boolean; totalDays: number; elapsed: number; back: string;
  /** ⛔ whether the job is still RUNNING. A deadline behind the rule on a job
   *  both sides have ticked has not bitten anybody — it is money owed, not work
   *  late — and the tab's own `atRisk` figure already makes exactly that
   *  distinction. See the legend. */
  biting: boolean;
};

/** the axis: symmetric log, so the actionable fortnight is not four pixels */
function place(days: number, span: number): number {
  const v = Math.sign(days) * Math.log1p(Math.abs(days));
  return 0.5 + (v / (2 * span)) * 0.94;
}

export function RunOut({ jobs, startCode }: { jobs: Job[]; startCode: string }) {
  const reduced = useReducedMotion();
  const theme = useMotionUITheme();
  const still = !!reduced || theme.minimal;


  const lane = React.useRef<HTMLDivElement>(null);
  const [sweeping, setSweeping] = React.useState(false);

  /* ⛔ `usePointerPosition` REPORTS IN PAGE SPACE AND TAKES NO CONTAINER — read
     off its own declaration, `() => { x, y }`, not guessed. The lane's own
     offset is subtracted here, which is better than a container option would
     have been: the value keeps tracking while the pointer is outside the lane,
     so the hand is already in the right place the moment it comes back rather
     than springing in from wherever it was left.
     ⚑ The spring drives a LOCAL motion value rather than the hook's own. The
     two packages ship their own copies of `motion-dom`, so `useSpring` will not
     take a `MotionValue` from the other one — a real constraint of this
     dependency tree, found by the compiler, and one bridge line answers it. */
  const pointer = usePointerPosition();
  const px = useMotionValue(0);
  const hand = useSpring(px, { stiffness: theme.transitions.lively.stiffness, damping: theme.transitions.lively.damping });
  const left = useTransform(hand, (v) => `${v}px`);
  React.useEffect(() => pointer.x.on("change", (v: number) => {
    const r = lane.current?.getBoundingClientRect();
    if (r) px.set(v - r.left);
  }), [pointer.x, px]);

  const span = Math.max(1, ...jobs.map((j) => Math.log1p(Math.abs(j.days))));
  /* ⛔ COLLIDING MARKS STACK, AND AT 390 THAT IS THE DIFFERENCE BETWEEN AN
     OBJECT AND A SMUDGE. Twenty-seven deadlines across three hundred pixels put
     eleven of them inside twelve pixels of each other — one blur of colour with
     ten unreachable links under the top one. Marks closer than `GAP` of the
     lane's width take the next of three rows, so a cluster reads as a cluster,
     every mark keeps its own 32px target, and the DENSITY becomes the thing you
     can see: where the lane is three deep, three things bite at once. */
  const GAP = 0.022, ROWS = 3;
  let row = -1, prev = -Infinity;
  const marks = jobs
    .map((j) => ({ ...j, at: place(j.days, span) }))
    .sort((a, z) => a.at - z.at)
    .map((m) => {
      row = m.at - prev < GAP ? (row + 1) % ROWS : 0;
      prev = m.at;
      return { ...m, row };
    });

  /* ⛔ the resting selection is keyed by CODE and not by index, because the
     marks are re-sorted onto the axis and an index into `jobs` is an index into
     a different order. A position that means one thing in one array and another
     thing in the next is how a door ends up pointing at the wrong job. */
  const start = Math.max(0, marks.findIndex((m) => m.code === startCode));
  const [at, setAt] = React.useState(start);
  const sel = marks[at] ?? marks[0];

  if (!jobs.length) {
    return (
      <div style={{ background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: 22 }}>
        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
          You are holding nothing. Nothing can run out. When you take a job on, it appears here with its
          deadline against today, and the rule down the middle is now.
        </span>
      </div>
    );
  }

  /* the nearest mark to the pointer, in lane coordinates — one pass, no
     per-mark listeners, so a lane of two hundred costs what a lane of ten does */
  const nearestTo = (px: number) => {
    const w = lane.current?.clientWidth ?? 1;
    let best = 0, d = Infinity;
    marks.forEach((m, i) => { const gap = Math.abs(m.at * w - px); if (gap < d) { d = gap; best = i; } });
    return best;
  };

  return (
    <div className="ro" style={{ background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: "18px 20px 20px", display: "grid", gap: 15 }}>
      <div className="ro-head">
        {/* ⛔ ROUND 14 · S3 · THE THIRD STATEMENT OF ONE ORGANISING PRINCIPLE
            INSIDE 500px. The door's heading is "Which one bites first", its
            line is "Everything you took on, soonest deadline first", and this
            said "Everything you hold, by when it bites". The lane's own axis is
            labelled `2.7y over · today · 5w`, which is the sentence drawn. */}
        {/* ⛔ THE LEGEND IS THE SECOND VERSION AND THE FIRST ONE LIED. It read
            "behind now · this fortnight · later" in three colours, which
            described zones on the axis — while the marks are coloured by FIELD,
            which is what every other surface in this product means by a hue.
            A legend that names a channel the drawing does not use is worse than
            none. It names the two channels the lane actually has. */}
        <span className="ro-legend">
          <i data-side="biting" />still running
          <i data-side="done" />ticked, waiting on money
        </span>
      </div>

      <div ref={lane} className="ro-lane"
        onPointerMove={(e) => {
          if (still) return;
          const r = e.currentTarget.getBoundingClientRect();
          setSweeping(true);
          setAt(nearestTo(e.clientX - r.left));
        }}
        onPointerLeave={() => { setSweeping(false); setAt(start); }}
      >
        {/* ⛔ THE WORD IS A SIBLING OF THE RULE AND NOT A CHILD OF IT. As a
            child it inherited the rule's own ink ground, and the contrast lens
            read the label at 1:1 — full ink on full ink — even though the eye
            saw it sitting clear of the rule on the lane's tint. A figure that
            is positioned outside its parent is still measured inside it. */}
        <span className="ro-now" aria-hidden />
        <i className="ro-now-lab" aria-hidden>now</i>

        {!still && sweeping && <motion.span className="ro-hand" aria-hidden style={{ left }} />}

        {marks.map((m, i) => (
          <Link key={m.code} href={`/brick/${m.code}`}
            className="ro-mark"
            aria-label={`${m.title} — ${m.overdue ? `${Math.abs(m.days)} days past its deadline` : `${m.days} days left`}${m.biting ? "" : ", already ticked"}`}
            data-on={i === at ? "true" : undefined}
            data-past={m.overdue ? "true" : undefined}
            data-quiet={m.biting ? undefined : "true"}
            onFocus={() => setAt(i)}
            style={{ left: `${(m.at * 100).toFixed(3)}%`, ["--ro-hue" as string]: m.hue,
                     ["--ro-row" as string]: String(m.row - 1) }}>
            <span className="ro-dot" />
          </Link>
        ))}

        {/* ⛔ ONE RING THAT TRAVELS, NOT TWENTY-SEVEN THAT FADE. `layoutId` is
            Motion's shared-layout animation: the same element is re-parented to
            whichever mark is selected, so the selection MOVES ALONG THE AXIS and
            the eye follows a journey rather than re-finding a new highlight. */}
        {!still && (
          <motion.span layoutId="ro-ring" className="ro-ring" aria-hidden
            style={{ left: `${(sel.at * 100).toFixed(3)}%`, ["--ro-hue" as string]: sel.hue,
                     ["--ro-row" as string]: String(sel.row - 1) }}
            transition={{ type: "spring", stiffness: theme.transitions.lively.stiffness, damping: theme.transitions.lively.damping }} />
        )}
      </div>

      <div className="ro-axis" aria-hidden>
        <span>{fmtDays(marks[0].days)}</span>
        <span>today</span>
        <span>{fmtDays(marks[marks.length - 1].days)}</span>
      </div>

      <Link href={`/brick/${sel.code}`} className="ro-read hoverable">
        <div className="ro-read-top">
          <span style={{ display: "inline-flex", gap: 12, alignItems: "center", minWidth: 0 }}>
            <DomainMark id={sel.domain as Parameters<typeof DomainMark>[0]["id"]} size={34} />
            <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
              <span className="ro-kicker">{at === start ? "NEXT UP" : sel.code}</span>
              <span className="ro-title">{sel.title}</span>
            </span>
          </span>
          <StateMark state={sel.state} showMeaning />
        </div>

        <Deplete elapsed={sel.elapsed} total={sel.totalDays} overdue={sel.overdue}
          over={sel.overdue ? Math.abs(sel.days) : 0} height={10} />

        <div className="ro-read-foot">
          <span style={{ display: "inline-flex", alignItems: "baseline", gap: 7 }}>
            <SpringNum value={Math.abs(sel.days)} size={32} weight={800} display
              tone={sel.overdue ? "var(--color-disputed)" : undefined} />
            <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
              {sel.overdue ? "days past the deadline" : "days left"}
            </span>
          </span>
          <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
            Back on the market {sel.back} if nothing happens
          </span>
          <Money gbp={sel.gbp} size={20} />
        </div>
      </Link>
    </div>
  );
}

function fmtDays(d: number): string {
  const n = Math.abs(d);
  const unit = n >= 365 ? `${(n / 365).toFixed(1)}y` : n >= 56 ? `${Math.round(n / 30)}mo` : n >= 14 ? `${Math.round(n / 7)}w` : `${n}d`;
  return d < 0 ? `${unit} over` : unit;
}
