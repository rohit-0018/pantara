"use client";
import * as React from "react";
import { motion, useTime, useTransform, useReducedMotion } from "motion/react";
import { SURFACE_HUE } from "@/lib/palette";
import type { Day } from "@/lib/house";

/* ⛔ §W2d · THE DAY RULE — THE TAB ANSWERS ITS OWN HEADLINE IN ONE OBJECT.

   The tab is called "What is running without you" and showed nothing running.
   `house.ts` says the india flow fires at 07:00 every day, both flows carry a
   `lastRun`, and the ledger below knows what every run today cost — three facts
   that were in the seed and on no screen, the first of them spent on the string
   "07:00, every day" inside a card 1,100px down the page.

   So: one full-bleed 24-hour rule, midnight to midnight. Every run that has
   already fired today is a filled stem at its hour, in the hue of the surface
   that took the most of its money, and the stem's HEIGHT is what that run spent
   — so the day has a shape and an expensive morning looks like one. `now` is a
   solid ink hairline carrying the clock time. The next scheduled fire is a
   HOLLOW stem ahead of it, because it has not happened.

   ⛔ IT IS COMPLETE AT REST (standing rule 1). The whole day is drawn in the
   served HTML before any observer fires. The only thing that ever moves is the
   `now` mark's breath, and under reduced motion it does not move either —
   nothing is lost, because the rule's whole content is its resting state.

   ⛔ WHERE IT SITS, AND WHY THAT IS THE FIX. It goes in the Doorway's `aside`,
   which is the 312px-wide by 776px-tall block of empty lavender three rounds of
   agents have now measured on this tab. The room was not too tall; it was
   empty. §S6 asked for a floor on `StateDoor`'s viewport height — that is a
   shared change across every tab using `shape="state"`, and it is still open
   for the other two that raised it. Here the height is earned instead.

   ⛔ MOTION SOURCE · motion://examples/react/use-time (MotionScore A), RESOLVED
   and on disk at `notes/motion/use-time.tsx`. Taken: its whole rule — ONE
   `useTime()` value, and everything that needs the clock derives from it with
   `useTransform` at its own rate, so there is no interval, nothing to keep in
   sync, and the derived values are motion values that never re-render React.
   `{ clamp: false }` is taken with it, because a clock that stops at the end of
   its first input range is not a clock. ⛔ Not taken: `var(--hue-1..3)`,
   `borderRadius: 5`, the blur layers and the spinning boxes.

   ⛔ COMPOSITION · 19–86 (refero style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991`):
   a full-width ruled line with marks and no container — "do not use a
   pageMaxWidth; allow content to span the full width", "avoid shadows". Not
   taken: its #000-on-#fff.
   ⚑ Searched refero for a departure-board / timetable display and rejected what
   came back: `"departure board timetable of upcoming times"` (web) returns only
   booking modals — Trip.com, DoorDash, Uber Eats, Acuity — none of which is a
   schedule DISPLAY. Named here so the query is not run a third time. */

const HOURS = [0, 3, 6, 9, 12, 15, 18, 21];

export function DayRule({ day, hue }: { day: Day; hue: { solid: string; room: string; deep: string } }) {
  const reduced = useReducedMotion();
  const time = useTime();
  /* one clock, one derived value. A 40s cycle at 0.06 amplitude is a breath you
     notice only if you look at it, which is what a "you are here" mark wants. */
  const breath = useTransform(time, [0, 40_000], [0, Math.PI * 2], { clamp: false });
  const glow = useTransform(() => 0.55 + Math.sin(breath.get()) * 0.2);

  const pct = (m: number) => `${(m / 1440) * 100}%`;
  const spend = day.marks.map((m) => m.spent);
  const top = Math.max(1, ...spend);

  /* ⛔ THE REVERSAL, STATED IN THE COMPONENT RATHER THAN IN A NOTE. With nothing
     on a clock the rule has no hours worth drawing, so it collapses to the one
     true sentence instead of drawing an empty day. */
  if (!day.marks.length && !day.next) {
    return (
      <p className="dr-empty">
        Nothing here is on a clock. Both of these wait for a message or a figure to move.
      </p>
    );
  }

  return (
    <figure className="dr" style={{ ["--dr-hue" as string]: hue.solid, ["--dr-deep" as string]: hue.deep }}>
      <figcaption className="dr-cap">
        <span>today</span>
        <span className="dr-cap-runs">
          {day.marks.length === 0
            ? "nothing has fired yet"
            : `${day.marks.length} run${day.marks.length === 1 ? "" : "s"} so far, ${day.marks.reduce((t, m) => t + m.spent, 0)} credits`}
        </span>
      </figcaption>

      <div className="dr-track">
        {/* ⛔ THE REST OF TODAY HAS NOT HAPPENED, and it is drawn that way —
            the same doctrine as the ledger row's half-weight tail past a hold.
            Without it the rule reads as a sparse chart rather than as a day
            that is two thirds unspent. */}
        <span className="dr-ahead" style={{ left: pct(day.nowMinute) }} />

        {/* the hours. Marks, never text on the rule itself. */}
        {/* the label is dropped on a narrow screen, not the mark: eight marks
            still read as a day, eight labels at 390 do not. Marked in the
            markup rather than with `nth-child`, which would change meaning the
            moment another element joins the track. */}
        {HOURS.map((h, i) => (
          <span key={h} className="dr-hour" data-minor={i % 2 ? "" : undefined} style={{ left: pct(h * 60) }}>
            <b>{String(h).padStart(2, "0")}</b>
          </span>
        ))}

        {/* every run that has already fired today */}
        {day.marks.map((m) => {
          const h = (SURFACE_HUE[m.surface] ?? SURFACE_HUE.flows).solid;
          return (
            <span
              key={`${m.flow}-${m.runN}`}
              className="dr-run"
              style={{
                left: pct(m.minute),
                height: `${18 + (m.spent / top) * 26}px`,
                background: h,
              }}
              title={`#${m.runN} · ${m.flowName} · ${m.spent} credits · ${m.reached} of ${m.steps}`}
            />
          );
        })}

        {/* the next fire, hollow, because it has not happened */}
        {day.next && !day.next.tomorrow && (
          <span className="dr-next" style={{ left: pct(day.next.minute) }} />
        )}

        {/* now */}
        <motion.span
          className="dr-now"
          style={{ left: pct(day.nowMinute), opacity: reduced ? 1 : glow }}
        />
        <span className="dr-now-label" style={{ left: pct(day.nowMinute) }}>{day.nowLabel}</span>
      </div>

      <p className="dr-next-line">
        {day.next
          ? <>next <b>{fmtMin(day.next.minute)}{day.next.tomorrow ? " tomorrow" : " today"}</b> · {day.next.flowName} · {day.next.cost} credits</>
          : <>nothing is on a clock — both of these wait for a message or a figure to move</>}
        {/* an object whose colour carries meaning has to say what the meaning
            is, once, on the screen — not in a comment and not in a tooltip a
            phone cannot open */}
        {day.marks.length > 0 && <span> · each mark is a run, as tall as it cost and coloured by where most of its money went</span>}
      </p>
    </figure>
  );
}

/* the hue a run wears on the rule is the surface that took the most of its
   money — `dayOf()` computes it from the run's own segments, so a run that spent
   most of itself in the Inbox is violet on the rule even inside a flow whose
   other runs are jade. */

const fmtMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
