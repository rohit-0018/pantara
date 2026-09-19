"use client";
import * as React from "react";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { DOMAIN_HUE } from "@/lib/palette";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import type { PriorRole } from "@/lib/types";

/* ─── ROUND 10 · §AI3 · THE PAST TRACK RECORD, AND WHY IT LOOKS WRONG ────────

   HIS ASK: *"Plus a linked past track record, added if the member wishes. Work
   done before Pantara, attached to the profile as history rather than as
   confirmed Pantara work. It must be visually distinguishable from confirmed
   work — a record nobody verified cannot look like one that somebody did."*

   ⛔ THE WHOLE DESIGN PROBLEM IS IN HIS LAST CLAUSE AND IT IS NOT A BADGE.
   A "Declared" chip beside a row that is otherwise identical to a confirmed
   row is a disclaimer, and a disclaimer is what you write when the drawing is
   lying. So the two are drawn in two different languages and they are not
   interchangeable at a glance from across the room:

     A CONFIRMED ROW (`components/Wall.tsx`) is a SOLID hairline-ruled row with
     a 3px confirm-green rule at its left edge, a domain dot, a code that
     exists, the counterparty who ticked it, a date and a figure. Every one of
     those is a fact another party put there.

     A PRIOR ROLE has none of those and must not borrow any of them. It is
     drawn on a DASHED spine in the member's own ink: no green, no code, no
     counterparty, no money, and the date is their own sentence rather than a
     date this product could sort by. **There is nothing on it for the eye to
     mistake, because there is nothing on it that a confirmation would have
     produced.**

   ⚑ AND IT KEEPS THE TWELVE HUES, which is not a contradiction. A domain is
   what the work was ABOUT and the member is allowed to say that; a domain is
   not a claim anybody has to verify. The hue is on the dash and on the field
   name, never as a filled ground — `BRIEF-14`: a ground on every member of a
   set distinguishes nothing, and these are all the same kind of thing.

   MOTION SOURCE · `motion://examples/react/scroll-linked-with-spring` — the
   spine DRAWS ITSELF downward as the block rises through the viewport,
   `useScroll` against the block's own box smoothed through `useSpring`'s
   physics via `useTransform`. It is a timeline and a timeline that arrives all
   at once is a list. At rest the spine is already at 55% of its length, so a
   page that never scrolls still shows a spine and every role on it. Standing
   rule ①.                                                                    */

export function Prior({ roles, name }: { roles: PriorRole[]; name: string }) {
  const box = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(box, { once: false, amount: 0.15 });
  const { scrollYProgress } = useScroll({ target: box, offset: ["start end", "center center"] });
  const grown = useTransform(scrollYProgress, [0, 1], [0.55, 1]);

  return (
    <div ref={box} className="pr-wrap">
      <span className="pr-spine" aria-hidden>
        <motion.span
          className="pr-spine-ink"
          style={reduced ? { scaleY: 1 } : { scaleY: grown }}
        />
      </span>

      <div className="pr-list">
        {roles.map((p, i) => {
          const hue = p.domain ? DOMAIN_HUE[p.domain] : null;
          return (
            <div key={`${p.org}-${i}`} className="pr-row" style={hue ? { ["--pr-hue" as string]: hue.deep } : undefined}>
              <span className="pr-dash" aria-hidden />
              <span className="pr-body">
                <span className="pr-head">
                  <b>{p.role}</b>
                  <span className="pr-org">{p.org}</span>
                </span>
                <span className="pr-when">{p.when}</span>
                {p.note && <span className="pr-note">{p.note}</span>}
              </span>
              {p.domain && <span className="pr-field">{DOMAIN_BY_ID[p.domain].name}</span>}
            </div>
          );
        })}
      </div>

      {/* ⛔ THE SENTENCE IS THE POINT AND IT IS SAID ONCE, at the bottom, where
          a reader arrives having already seen that none of these rows carries a
          code or a counterparty. Said at the top it would be a disclaimer
          protecting a drawing that needed protecting. */}
      <span className="pr-said" data-lit={inView && !reduced ? "" : undefined}>
        {name}&rsquo;s own account of work before Pantara. <b>Nobody here confirmed any of it</b>,
        and none of it moves standing.
      </span>
    </div>
  );
}
