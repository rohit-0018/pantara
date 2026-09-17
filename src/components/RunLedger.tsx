"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { SpringNum } from "./draw";
import { SURFACE_HUE } from "@/lib/palette";
import type { FlowRun, RunSegment } from "@/lib/house";
import { ago, clock } from "@/lib/fmt";

/* ⛔ §W2c · THE RUN LEDGER — THE SIGNATURE OBJECT OF PANTARA FLOWS.

   THE MEASUREMENT THAT PRODUCED IT. The tab's headline is "What is running
   without you" — a question about TIME and MONEY — and its leading object was a
   node canvas, which answers "what is connected". The two flows had fired 85
   times, spent 610 credits and run every morning at 07:00, and not one of those
   three facts was drawn anywhere on the surface. The canvas was 79.5% empty
   (122,312px² of 598,000), a scroll trap at both widths, one tab stop with no
   aria-live, 26.6% visible on a phone with no pan — and everything it produced
   was destroyed by its own Stop button.

   So the ledger leads and the graph is what you open on a row.

   ⛔ REFERENCES — composition, and nothing else.
   · 19–86 (refero style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991`, 19-86.fr), style
     pulled in full: "architectural blueprint on white marble… crisp 1px
     horizontal rules, tight tabular alignment, and a full-width list structure
     that creates a technical, document-like rhythm." Table row padding 5px top /
     8px bottom over a 1px rule; header cell 12px to its rule. Its don't-list:
     "do not use a pageMaxWidth; allow content to span the full width", "avoid
     shadows or complex gradients". TAKEN: the full-bleed ruled sheet and that
     exact row rhythm. ⛔ NOT TAKEN: its palette entirely — it is pure #000 on
     #fff with one grey — its 0px radius, its single 400 weight.
   · Anthropic Console → Settings → Cost (refero `d3ea6f84-6fc4-403d-b9a1-07db45aea912`,
     image opened): a daily cost chart whose bars are STACKED AND KEYED BY WHICH
     MODEL SPENT IT. TAKEN: spend keyed by what spent it. ⛔ NOT TAKEN: its
     near-black ground, its donut, its 90%-empty plot.
   · Make, us2.make.com history (refero `c6dc6624-d940-413b-9f2b-a8056cbd46c6`,
     image opened): STARTED · RUN NAME · TRIGGER · STATUS · DURATION · CREDITS,
     with activity rows interleaved with runs. TAKEN: credits as a first-class
     column of a run, and the manual-run distinction ("Manual run by Liam").
     ⛔ NOT TAKEN: its purple sidebar, its grey table chrome, its tab ORDER —
     Make puts DIAGRAM first and this tab's own headline asks what is RUNNING.
   · Operate (refero `a0f473eb-0310-4df5-b5f6-5bc124ad5954`, full style): card
     elevation is a hairline inset border, never a shadow; mono is reserved for
     data labels at 14–16px with 0.050–0.300em. TAKEN: the hairline weight and
     the data-label type rule. ⛔ NOT TAKEN: its palette, whose violet sits near
     Amethyst by coincidence.

   ⛔ WHAT MAKES IT PANTARA'S AND NOBODY ELSE'S. Every other product in that set
   draws spend in one colour because it has only one kind of spend. This product
   has twelve fields with a settled hue each (`src/lib/palette.ts`), so a row of
   this ledger is a picture of WHICH PARTS OF YOUR BUSINESS AN AUTOMATION
   TOUCHED AND WHAT EACH ONE COST. From across a room: a sheet of pale ruled
   rows, each an unequal ribbon of colour, no two alike.

   ⛔ AT REST IT IS FINISHED (standing rule 1). The sheet is 85 completed rows
   before anything is pressed. The only thing that ever animates is the newest
   row, and it animates because it is being written. */

/* ⛔ MOTION, AND WHERE EVERY FRAME OF IT COMES FROM (`walk` rule 14).
   · motion://examples/react/use-time — RESOLVED, source at `notes/motion/use-time.tsx`.
     Taken: one clock, and everything that needs it derives from that one value
     rather than holding a timer of its own. Here the live row's segments derive
     from the run's own step count, which is the same rule one level up: there is
     no interval in this file.
   · motion://examples/react/shared-layout-animation — RESOLVED, source at
     `notes/motion/shared-layout-animation.tsx`. Taken: `AnimatePresence` with a
     height/opacity pair for the opened row, and its `duration: 0.2` order of
     magnitude for a disclosure the reader asked for. Not taken: its `layoutId`
     underline, its shadow stack, its `#eee`.
   The opened row's curve is `ui` from `motion.theme.ts` written out, because
   this file's disclosure and the step palette's are the same gesture and must
   not drift apart. */

export function RunLedger({
  runs, live, spent, spentAll, cost, houseAllowance, preview, onOpenRun,
}: {
  runs: FlowRun[];
  /** the run in progress, written BEFORE it runs — §B1 */
  live: FlowRun | null;
  /** what THIS flow's rows add up to */
  spent: number;
  /** what every flow on the account has spent — the pool is shared, so the line
      across the sheet has to be drawn against the shared figure and not this
      sheet's own */
  spentAll: number;
  cost: number;
  houseAllowance: number;
  preview: boolean;
  onOpenRun?: (n: number) => void;
}) {
  const reduced = useReducedMotion();
  const [open, setOpen] = React.useState<number | null>(null);
  const [showAll, setShowAll] = React.useState(false);

  const shown = showAll ? runs : runs.slice(0, 9);
  const rows = live ? [live, ...shown] : shown;

  /* ⛔ THE POOL'S EDGE IS A LINE ACROSS THE SHEET, not a caption. Counting down
     from the newest row, the row at which this month's spend has used up the
     allowance is where the rule sits — so "what a flow costs you" is a distance
     you can see rather than a division you have to do. */
  const runsLeft = cost > 0 ? Math.floor((houseAllowance - spentAll) / cost) : Infinity;

  /* the tab's own hue reaches the sheet as three custom properties rather than
     three CSS tokens, so `src/lib/palette.ts` stays the one place the twelve
     hues and the surface hues are written down */
  const h = SURFACE_HUE.flows;
  return (
    <div style={{
      display: "grid", gap: 0,
      ["--rl-hue" as string]: h.solid, ["--rl-room" as string]: h.room, ["--rl-deep" as string]: h.deep,
    }}>
      {/* ── the header cell, 12px to its rule (19–86) ─────────────────── */}
      <div className="rl-head">
        <span>run</span>
        <span>fired</span>
        <span>what it reached into, and what each part cost</span>
        <span style={{ textAlign: "right" }}>credits</span>
        <span style={{ textAlign: "right" }}>steps</span>
      </div>

      {rows.map((r) => {
        const isLive = live != null && r.n === live.n;
        return (
          <React.Fragment key={r.n}>
            <button
              type="button"
              className="rl-row"
              aria-expanded={open === r.n}
              onClick={() => { setOpen((o) => (o === r.n ? null : r.n)); onOpenRun?.(r.n); }}
              data-open={open === r.n ? "" : undefined}
              data-live={isLive ? "" : undefined}
            >
              {/* ⛔ A MANUAL RUN IS MARKED AS ONE. Make's history keeps the same
                  distinction ("Manual run by Liam") and this tab needs it most,
                  because the only run a member could previously watch was a
                  manual one that pretended to be scheduled. */}
              <span className="fig rl-n" data-by={r.by}>#{r.n}</span>
              <span className="rl-when">
                {isLive ? "now" : clock(r.at)}
                <b>{isLive ? "started by you" : r.by === "hand" ? `by you · ${ago(r.at)}` : ago(r.at)}</b>
              </span>
              <Ribbon run={r} live={isLive} reduced={!!reduced} />
              <span className="fig rl-credits">
                {/* the product's own figure component, not `AnimateNumber` raw:
                    it renders the real number as TEXT at rest, which a table
                    cell needs — a bare AnimateNumber puts a column of digits
                    into the cell's accessible name. `draw.tsx` carries its
                    Motion+ provenance. */}
                {isLive ? <SpringNum value={r.spent} size={13} weight={700} /> : r.spent}
              </span>
              <span className="fig rl-steps" data-outcome={r.outcome}>
                {r.reached} of {r.segments.length}
                <b>{OUTCOME[r.outcome]}</b>
              </span>
            </button>

            {/* ── the row opened: every step it passed through, and the door
                   into the work it produced. §⑪ — before this, the run was the
                   only thing on the tab that produced anything and it
                   contributed none of the page's thirteen hrefs. ────────── */}
            <AnimatePresence initial={false}>
              {open === r.n && (
                <motion.div
                  initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.26, ease: [0.26, 0.02, 0.23, 0.94] }}
                  style={{ overflow: "hidden" }}
                >
                  <div className="rl-open">
                    {r.segments.map((s, i) => (
                      <Step key={s.node} s={s} i={i} preview={preview} />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </React.Fragment>
        );
      })}

      {/* ⛔ A FIGURE CARRIES ITS DENOMINATOR (standing rule 5). Nine rows are not
          eighty-five, and a sheet that quietly shows the newest nine is how a
          `.slice()` gets read as a population. */}
      <div className="rl-foot">
        <span>
          {showAll
            ? `All ${runs.length} runs. ${spent} credits between them.`
            : `The newest ${shown.length} of ${runs.length} runs. All ${runs.length} together have spent ${spent} credits.`}
        </span>
        {runs.length > shown.length && (
          <button type="button" onClick={() => setShowAll(true)}>Show the other {runs.length - shown.length}</button>
        )}
        {showAll && <button type="button" onClick={() => setShowAll(false)}>Show the newest nine</button>}
        <span className="rl-pool">
          {Number.isFinite(runsLeft)
            ? `${runsLeft.toLocaleString("en-GB")} more runs inside this month's ${houseAllowance.toLocaleString("en-GB")} on House`
            : `Free to run — no step in it costs credits`}
        </span>
      </div>
    </div>
  );
}

const OUTCOME: Record<FlowRun["outcome"], string> = {
  running: "running now",
  finished: "ran to the end",
  released: "you released it",
  held: "waiting on you",
  stopped: "you stopped it",
};

/* ── the ribbon: the row IS the run ──────────────────────────────────────── */

function Ribbon({ run, live, reduced }: { run: FlowRun; live: boolean; reduced: boolean }) {
  return (
    <span className="rl-ribbon" aria-hidden>
      {run.segments.map((s, i) => {
        const h = SURFACE_HUE[s.surface] ?? SURFACE_HUE.flows;
        const gate = s.kind === "hold-for-approval";
        if (gate) {
          /* ⛔ THE HOLD IS A GATE DRAWN ACROSS THE ROW, and everything right of
             it is drawn in the hue's ROOM rather than its SOLID — because it has
             not happened. That is what "every flow shipped here stops before it
             acts in public" looks like, rather than a sentence about it. */
          return <span key={s.node} className="rl-gate" />;
        }
        if (!s.cost) return <span key={s.node} className="rl-tick" style={{ background: s.ran ? h.solid : "var(--color-ink-4)" }} />;
        return (
          <motion.span
            key={s.node}
            className="rl-seg"
            style={{ flexGrow: s.cost, background: s.ran ? h.solid : h.room }}
            /* the live row writes itself left to right as each step fires:
               the animation and the record are the same object, which is what
               makes Stop survivable — it writes an outcome onto a row that is
               already there rather than erasing the only copy. */
            initial={live && !reduced ? { scaleX: 0 } : false}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          />
        );
      })}
    </span>
  );
}

function Step({ s, i, preview }: { s: RunSegment; i: number; preview: boolean }) {
  const h = SURFACE_HUE[s.surface] ?? SURFACE_HUE.flows;
  /* ⛔ IN PREVIEW, A READ IS REAL AND A DO IS NOT — and the doors follow that
     line exactly rather than all going dead together. The banner says a run
     reads your real record and posts nothing: so the figures it read, the answer
     it got and the people it found are all there to open, and the jobs it would
     have posted are not, and the row says which is which instead of leaving a
     dead string. Sending a member to /market to look for four postings that
     were never made would be the fourth thing on this tab claiming something
     the product did not do. */
  const dead = preview && s.role === "do";
  const body = (
    <>
      <span className="rl-step-n fig">{i + 1}</span>
      <span className="rl-step-name">{s.name}</span>
      <span className="rl-step-line">{s.ran ? s.line : "Did not run."}</span>
      <span className="fig rl-step-cost">{s.cost ? `${s.cost}c` : "free"}</span>
      {s.ran && s.href && !dead && <span className="rl-step-door">open {s.door} →</span>}
      {s.ran && dead && <span className="rl-step-door" data-dead="">not carried out</span>}
    </>
  );
  const style = { ["--step-hue" as string]: h.solid, ["--step-room" as string]: h.room, ["--step-deep" as string]: h.deep };
  if (!s.ran || !s.href || dead) {
    return <span className="rl-step" data-ran={s.ran ? "" : undefined} style={style}>{body}</span>;
  }
  return <Link href={s.href} className="rl-step" data-ran="" data-door="" style={style}>{body}</Link>;
}
