"use client";
import * as React from "react";
import { AnimateActivity } from "motion-plus/animate-activity";
import { LayoutGroup } from "motion/react";

/* ─── ROUND 13 · §④ · WHAT CAN BE TAKEN TODAY ────────────────────────────────

   ⛔ THE PAGE ALREADY SAID THE THING IT WOULD NOT DO. `/block`'s own subheading
   reads *"Everything in step one can begin today"* — and then prints all six
   steps at equal weight, closed ones included, so the reader who came here to
   find work has to scan past two settled steps and two blocked ones to reach
   the two rows they could actually claim. The sentence was an instruction to
   the reader to do by eye what the page has the data to do for them.

   MOTION SOURCE · Motion+'s `AnimateActivity`,
   motion://docs/react/animate-activity — `mode: "visible" | "hidden"` with
   `layoutMode: "pop"`, which takes the hidden subtree out of layout while it
   leaves so the steps below close the gap rather than jumping into it. It had
   ZERO uses in this product. `LayoutGroup` around the set is what makes the
   remaining steps travel together instead of each animating against its own
   previous box.

   ⛔ AT REST EVERY STEP IS SHOWN. The filter is off in the served HTML and the
   page is the whole project, which is what somebody arriving from the market
   needs. Turning it on is a choice, and it is a choice the page can undo. A
   default of "hide most of this" would be a surface that lies about how much
   work is in front of you.

   AMPLITUDE, declared and measured (F2) · on BL-0130 the filter removes four of
   six steps and about 1,100px of page. That is the largest layout change in the
   product and the one most worth animating, because a list that re-forms
   instantly under your eye reads as a different list rather than the same one
   with rows taken out. */

export type Step = { key: string; takeable: number; node: React.ReactNode };

export function Steps({ steps }: { steps: Step[] }) {
  const [only, setOnly] = React.useState(false);
  const live = steps.filter((s) => s.takeable > 0).length;
  const total = steps.reduce((t, s) => t + s.takeable, 0);

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {live > 0 && live < steps.length && (
        <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
          <button type="button" onClick={() => setOnly((v) => !v)} className="steps-only" data-on={only ? "" : undefined}>
            {only ? `Showing ${live} of ${steps.length} steps` : `Only what can be taken today`}
          </button>
          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
            {total} {total === 1 ? "job is" : "jobs are"} open across {live} {live === 1 ? "step" : "steps"}
          </span>
        </div>
      )}
      <LayoutGroup>
        <div style={{ display: "grid", gap: 0 }}>
          {steps.map((s) => (
            <AnimateActivity key={s.key} layoutMode="pop"
              mode={!only || s.takeable > 0 ? "visible" : "hidden"}>
              <div>{s.node}</div>
            </AnimateActivity>
          ))}
        </div>
      </LayoutGroup>
    </div>
  );
}
