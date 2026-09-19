"use client";
import * as React from "react";
import { AnimateActivity } from "motion-plus/animate-activity";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Icon } from "./icons";
import { REACH_WORD, MY_REACH_WORD, type Attachment, type Reach } from "@/lib/attach";

/* ─── ROUND 10 · §AK1–3 · ATTACHMENTS, AND WHO MAY OPEN EACH ONE ─────────────

   HIS ASK: any profile may attach documents; **any of them may be hidden or put
   behind a bar, per item**; and — *"think of a smart way of displaying all
   these different functionality elements without having too much on a screen,
   yet having all the functionality there."* §AK3 says the display problem is
   the real work, and he is right.

   COMPOSITION · refero, Wealthsimple's documents page (my.wealthsimple.com/app/
   docs, screen 33b7bd36), opened and read. TAKEN: one row per file, a title,
   and a meta line of facts separated by RULES rather than by punctuation —
   which is the same treatment `BRIEF-14` arrived at independently for this
   product, so it is the reference agreeing rather than the reference deciding.
   ⛔ REFUSED: its bordered white card per row. Again.

   ⛔ THE DISPLAY ANSWER, AND IT IS A SUBTRACTION RATHER THAN A DISCLOSURE
   WIDGET. The obvious build is a dropdown on every row — five options, a
   chevron, a popover, on every file. That is five controls where a reader
   wanted none, and on a profile with four attachments it is twenty things.

   So: **reach is a WORD in the row's own meta line, not a control.** A reader
   sees who may open each file in the same breath as what it is. The OWNER — and
   only the owner — sees that word become a control, in place, with no popover:
   pressing it walks the five values. Nobody else's screen carries the
   mechanism at all, which is the only honest way to have "all the
   functionality there" without it being on everybody's screen.

   ⛔ AND WITHHELD IS SHOWN, NEVER OMITTED. A row a reader may not open keeps
   its place and its kind, loses its NAME, and states the clause it failed. A
   list that silently drops rows teaches a reader that what they see is
   everything — `BRIEF-4.md` §T, and `lib/attach.ts` holds the one function
   that decides it.

   MOTION SOURCE · `AnimateActivity`, motion://docs/react/animate-activity, with
   `layoutMode="pop"` — pressing a reach walks it to the next value and the row
   RE-STATES itself, so the reader sees which files just changed hands rather
   than a silent label swap. `LayoutGroup` keeps the rows travelling together.

   ⛔ AT REST the whole list is present, every row legible, the owner's control
   already labelled with its current value. Nothing is behind a disclosure.   */

const ORDER: Reach[] = ["open", "mutuals", "society", "private", "bar"];

export type Row = {
  a: Attachment;
  ok: boolean;
  why: string;
};

export function Attachments({ rows, mine, note }: {
  rows: Row[];
  /** true when the reader owns these — the only reader who gets the control */
  mine: boolean;
  /** the one line under the list, when the surface has something to say */
  note?: string;
}) {
  /* the owner's local overrides. A demo has no server, and pretending it does
     by doing nothing would be worse than saying so — the control changes what
     is on screen and `INVENTED.md` records that it stops there. */
  const [moved, setMoved] = React.useState<Record<string, Reach>>({});
  const reduced = useReducedMotion();

  return (
    <LayoutGroup>
      <div className="att">
        {rows.map(({ a, ok, why }) => {
          const reach = moved[a.id] ?? a.reach;
          const shown = mine ? true : ok;
          return (
            <div key={a.id} className="att-row" data-shut={shown ? undefined : ""}>
              <span className="att-mark" aria-hidden>
                <Icon name={a.kind === "picture" ? "grid" : "clerk"} size={15} />
              </span>

              <span className="att-body">
                {/* ⛔ A WITHHELD ROW LOSES ITS NAME AND KEEPS ITS KIND. Naming
                    the file would leak the thing the reach exists to protect;
                    removing the row would lie about how much is there. */}
                <b>{shown ? a.name : a.kind === "picture" ? "A picture" : "A document"}</b>
                <span className="att-meta">
                  <span>{shown ? a.claim : "Withheld"}</span>
                  {mine ? (
                    <Walk reach={reach} onWalk={(r) => setMoved((m) => ({ ...m, [a.id]: r }))} />
                  ) : (
                    <span className="att-reach" data-bar={reach === "bar" ? "" : undefined}>
                      {ok ? REACH_WORD[reach] : why}
                    </span>
                  )}
                </span>
              </span>

              {/* the bar is a NUMBER on a door and never a stronger lock, so it
                  is the one reach that shows its arithmetic */}
              {reach === "bar" && a.bar && (
                <span className="att-bar">
                  <span className="fig">{a.bar.minDelivered}</span> confirmed
                  <span className="fig">{a.bar.minStanding}</span> standing
                </span>
              )}

              <AnimateActivity layoutMode="pop" mode={shown ? "visible" : "hidden"}>
                <motion.span className="att-open"
                  whileHover={reduced ? undefined : { x: 2 }}
                  transition={{ type: "spring", stiffness: 520, damping: 30 }}
                  aria-hidden={!shown}>Open <span aria-hidden>→</span></motion.span>
              </AnimateActivity>
            </div>
          );
        })}
        {note && <span className="att-note">{note}</span>}
      </div>
    </LayoutGroup>
  );
}

/* the reach, in place. No popover, no chevron, no fifth thing on the row: the
   word IS the control and pressing it walks to the next value. */
function Walk({ reach, onWalk }: { reach: Reach; onWalk: (r: Reach) => void }) {
  const next = ORDER[(ORDER.indexOf(reach) + 1) % ORDER.length];
  return (
    <button type="button" className="att-reach att-walk" data-bar={reach === "bar" ? "" : undefined}
      onClick={() => onWalk(next)}
      aria-label={`Who may open this: ${MY_REACH_WORD[reach]}. Press for ${MY_REACH_WORD[next]}.`}>
      {MY_REACH_WORD[reach]}
      {/* ⛔ AND NO `sr-only` ID. The first version printed the attachment's id
          into the button for a screen reader, which read "Anyone at-363" aloud
          and put a token into this tab's word count for every row. The button
          already has an `aria-label` that says what it does and what it will
          do next; the id is a key, not a fact. */}
      <span className="att-walk-mark" aria-hidden>
        <svg width="9" height="9" viewBox="0 0 10 10"><path d="M3 2.5 6.5 5 3 7.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
    </button>
  );
}
