"use client";

/* ─── ROUND 20 · W4 · THE GANTT ──────────────────────────────────────────────

   **The computation is `lib/gantt.ts` and the argument for the row is there.**
   This file is the drawing, and every decision in it is made against ONE
   measurement: **the busiest project draws 5 live rows, the median draws 2, and
   two draw none.**

   > # ⛔ **THIS CHART FAILS FOR EMPTINESS, NOT CLUTTER — WHICH IS THE OPPOSITE OF THIS PRODUCT'S USUAL FAILURE.**
   > *An adversary counted ~26 drawn marks to state two facts on a typical
   > block.* **Scaffolding must not outnumber content**, so: **no gridlines, no
   > axis ticks, no legend, no header row, no status colour, no percentage and
   > no delay badge.**

   ⚑ **AND THE BRACKET IS ONE ELEMENT, NOT FOUR.** *The obvious build is two
   uprights, a spine and a median tick — four marks per row, eight on a median
   project before a single fact is drawn.* **It is one box with a left and right
   border and a single tick inside: two marks, and the tick is the only extra.**

   ── WHAT IS DRAWN, AND WHAT IS REFUSED ─────────────────────────────────────

   - **THE FACT BAR** — solid, full ink, the heaviest thing on the row, because
     it is the only thing that actually happened. **A job nobody has claimed has
     NO fact bar**, and that is the common case.
   - **THE BRACKET** — where jobs of this sort normally finish, from the pooled
     record. *Not a filled rectangle: a filled range is a third grey box on a
     product whose standing complaint is too many boxes.*
   - ⛔ **LATENESS IS NEVER A HUE.** *`lib/bands.ts` already rules that urgency
     is WEIGHT, and a ruling outranks a population.* **Past the right-hand
     upright the bar THICKENS** — a late row breaks the rhythm and is found
     without reading, and the DISTANCE past the upright is the amount, so
     nothing has to say it.
   - ⛔ **ZERO LINES AT REST.** *An unstarted job's start is parked at the day
     its last blocker is projected to finish, so the horizontal GAP between one
     row and the next IS the dependency and the staircase is the chain.* **On
     hover or focus of one row — and only then — its edges appear. Driven: a job
     has at most 2 blockers and at most 3 dependents, so touching any row draws
     at most FIVE marks, ever.**
   - ⛔ **THE WORD "TODAY" APPEARS NOWHERE.** `NOW` is frozen in `taxonomy.ts`.
     **The rule carries its date, because it is not today.**

   MOTION SOURCE · none. **This chart has no entrance.** A bar that grows on
   arrival animates a measurement, and `STILL.md`'s standing rule is that motion
   on a figure is a claim the figure is being watched. The only movement is the
   hover edges, which are a response to a person.                             */

import * as React from "react";
import Link from "next/link";
import { StateMark } from "./prim";
import { at, POOLED, SLIP, type GanttView, type GanttRow } from "@/lib/gantt";
import { DAY } from "@/lib/taxonomy";
import { withFrom } from "@/lib/from";

const day = (t: number) => new Date(t).toISOString().slice(0, 10);
const pct = (v: number) => `${(v * 100).toFixed(2)}%`;

export function Gantt({ view, home }: { view: GanttView; home: string }) {
  const [lit, setLit] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const out = (h: string) => withFrom(h, home);

  if (!view.rows.length) {
    return (
      <p className="gt-none">
        Every job in this project has closed. There is nothing left on the clock.
      </p>
    );
  }

  /* the rows lit by the touched one: its blockers and its dependents, and the
     bound is five because the record says so */
  const row = view.rows.find((r) => r.brick.code === lit) ?? null;
  const edge = new Set<string>(row ? [...row.blockers, ...row.dependents] : []);

  return (
    <div className="gt" data-lit={lit ? "" : undefined}
      data-rows={view.rows.length} data-closed={view.closed.length}>
      {/* ⛔ THE PRESENT, AND IT CARRIES ITS DATE BECAUSE IT IS NOT TODAY. */}
      <span className="gt-now" style={{ left: pct(at(view.now, view)) }} aria-hidden>
        <i className="fig">{day(view.now)}</i>
      </span>

      {view.rows.map((r) => (
        <Bar key={r.brick.code} r={r} view={view} out={out}
          lit={lit === r.brick.code} edged={edge.has(r.brick.code)}
          onTouch={() => setLit(r.brick.code)} onLeave={() => setLit(null)} />
      ))}

      <span className="gt-scale">
        <i className="fig">{day(view.from)}</i>
        <b>
          {/* ⛔ NOT `.fig`. The mono face's comma advance rendered 1,341 as
              "1, 341" — wide enough to read as two numbers. This is
              provenance, not a live figure, so it is prose. */}
          {POOLED.median}d typical · {POOLED.p25}–{POOLED.p75} · from {POOLED.n.toLocaleString()} finished jobs
        </b>
        <i className="fig">{day(view.to)}</i>
      </span>

      {/* ⛔ THE CLOSED HALF IS ONE LINE. Spans from posting run past 1,100 days
          and are undrawable at any useful scale — collapsing them is what keeps
          a nine-job project at one to five rows. */}
      {view.closed.length > 0 && (
        <button type="button" className="gt-closed" onClick={() => setOpen(!open)} aria-expanded={open}>
          <b className="fig">{view.closed.length}</b> finished
          {view.closedLast && <> · the last landed <b className="fig">{day(view.closedLast)}</b></>}
          <span aria-hidden>{open ? "⌄" : "›"}</span>
        </button>
      )}
      {open && (
        <span className="gt-done">
          {view.closed.map((b) => (
            <Link key={b.code} href={out(`/brick/${b.code}`)} className="gt-done-row">
              <i className="fig">{b.code}</i>{b.title}
            </Link>
          ))}
        </span>
      )}
    </div>
  );
}

function Bar({ r, view, out, lit, edged, onTouch, onLeave }: {
  r: GanttRow; view: GanttView; out: (h: string) => string;
  lit: boolean; edged: boolean; onTouch: () => void; onLeave: () => void;
}) {
  const l = at(r.bracket.p25, view), rr = at(r.bracket.p75, view);
  const med = at(r.bracket.median, view);
  /* ⛔ A BAR STARTING BEFORE THE WINDOW IS CLAMPED, NEVER FADED — cut with a
     notch, and the true figure goes in the label column. */
  const clamped = !!r.fact && r.fact.from < view.from;
  const fl = r.fact ? at(r.fact.from, view) : 0;
  const fr = r.fact ? at(r.fact.to, view) : 0;
  const inDays = r.fact ? Math.round((r.fact.to - r.fact.from) / DAY) : 0;

  return (
    /* ⛔ ROUND 23 · G6 · THE ROW SAYS WHAT IT IS. `npm run studio` asks this
       chart whether a job it just moved started, and `G3` paid for the
       alternative: a reader that searched the page's PROSE for a word found
       it in a legend and reported that one tick had closed a job. */
    <span className="gt-row" data-job={r.brick.code} data-started={r.fact ? "" : undefined}
      data-ran={r.ran} data-lit={lit ? "" : undefined} data-edge={edged ? "" : undefined}
      onMouseEnter={onTouch} onMouseLeave={onLeave} onFocus={onTouch} onBlur={onLeave}>
      <Link href={out(`/brick/${r.brick.code}`)} className="gt-label">
        <StateMark state={r.brick.state as never} size="sm" />
        <span className="gt-t">{r.brick.title}</span>
        {r.fact && <span className="fig gt-in">{inDays}d in</span>}
        {/* ⛔ AT REST A JOB WITH BLOCKERS SAYS SO IN QUIET INK. NO EDGES. */}
        {r.blockers.length > 0 && (
          <span className="gt-waits">waits on {r.blockers.length}</span>
        )}
      </Link>

      <span className="gt-track">
        {/* the bracket — ONE element, two borders, one tick */}
        <span className="gt-bracket" style={{ left: pct(l), width: pct(Math.max(0.004, rr - l)) }} aria-hidden>
          <i style={{ left: pct((med - l) / Math.max(0.0001, rr - l)) }} />
        </span>
        {r.fact && (
          <span className="gt-fact" data-late={r.late ? "" : undefined} data-clamped={clamped ? "" : undefined}
            style={{ left: pct(clamped ? 0 : fl), width: pct(Math.max(0.004, fr - (clamped ? 0 : fl))) }}
            aria-hidden />
        )}
        <span className="gt-said">
          {/* ⛔ ROUND 20 · W12 · THE OBJECT NEVER READS "LATE". It reads the
              count: "running 254 days · 0 of 1,341 finished jobs took that
              long." The count is the argument, and a reader must be able to
              say the sample is wrong. `lib/gantt.ts` `SLIP` carries how the
              bar chose itself. */}
          {r.fact
            ? r.late
              ? <>running <b className="fig">{r.ran}d</b> · <b className="fig">{SLIP.longerThan(r.ran)}</b> of{" "}
                 {POOLED.n.toLocaleString()} finished jobs took that long</>
              : <>ran <b className="fig">{inDays}d</b></>
            : <>expected <b className="fig">{day(r.projectedFinish)}</b>{r.blockers.length ? <> · cannot start until {r.blockers.join(" and ")} closes</> : null}</>}
          {/* ⛔ WHAT MOVES WHEN IT SLIPS — days, not steps. `blocks.ts`'s
              `critical` counts STEPS; this is the chain in days, because a
              seven-day slip on the longest path moves the project seven days
              and a slip off it moves nothing until it eats its slack. */}
          {r.dependents.length > 0 && (
            <> · <b className="fig">{r.dependents.length}</b>{" "}
              {r.dependents.length === 1 ? "job moves" : "jobs move"} with it</>
          )}
        </span>
      </span>
    </span>
  );
}
