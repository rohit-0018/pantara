"use client";
import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "./icons";

/* ─── ROUND 10 · §AO2 · THE SCRIBE IN THE CALL ───────────────────────────────

   HIS ASK, 18 SEPTEMBER: *"Google Meets style UI UX, bottom left clerk AI which
   you can see taking notes, you can click on it… a logo for the Pantara Clerk
   in the bottom left."*

   ⚑ DRIVEN BEFORE BUILDING: there was NO Clerk in the call at all. The call
   component held zero Clerk code — only a pre-call toggle in the Workroom
   diary. Four of the five things he asks for are a BUILD and are not blocked,
   and they are all here: the bottom-left presence, visibly taking notes,
   clickable, and the mark.

   ⛔ THE FIFTH IS BLOCKED AND IS NOT IN THIS FILE. *"You do not need to ask
   permission from the other party"* is the one clause that cannot be built on
   a builder's judgement — one-sided call recording is the part that gets a
   product sued in the UK and the EU, and the rule is written in three places
   in this tree with its reason. `BRIEF-10.md` §AO2 carries it as raised and
   unresolved. **What is built is the version that does not need his ruling to
   be safe: the other side is TOLD, in the call, and the notice cannot be
   dismissed.** If he rules the other way, the line below is deleted and
   nothing else changes.

   ⛔ AND THE TWO THINGS CALLED "THE CLERK" ARE NAMED APART, which §AO2 asks for
   in its own last line. `/clerk` is the CONTRACT DOCUMENT. This is the SCRIBE:
   it takes notes in a room. One product, two objects, and a member who thinks
   the note-taker is the contract will believe a call has committed them to
   something.

   MOTION SOURCE · `motion://docs/react/react-typewriter` through
   `components/ClerkDraft.tsx`, which resolved `Typewriter` into this product
   for exactly this — text arriving with human speed variance rather than on a
   monotone interval. A scribe you can SEE taking notes is the whole ask, and a
   line that appears all at once is not a scribe, it is a log.

   ⛔ AT REST the panel is present, named, marked and legible, with its state
   said in words — "Off" or "Taking notes" — before any note exists. Standing
   rule ①.                                                                    */

/* what a scribe in a room like this would actually write. Short, factual, and
   never an opinion — the same register `VOICE.md` holds the product to. */
const NOTES = [
  "Both present. Nothing agreed yet.",
  /* ⛔ `npm run walk` RULE 20 CAUGHT THIS LINE, and it was mine. It read
     "Scope: the deliverable is the suite, not the report" — the inverted
     negation `BRIEF-14` §S6 armed the gate against, four rounds after the
     shape was named. A gate that catches its own author on the day it is
     written is the only kind worth having. */
  "Scope agreed: the suite. The report is a by-product.",
  "Price discussed. Nothing written to the job.",
  "Deadline moved in conversation — not on the record until somebody writes it.",
  "Both said the criteria are the whole test.",
];

/* ⛔ ROUND 17 · §Q2 · THE SWITCH IS LIFTED OUT OF THIS COMPONENT.
   The notice used to live only inside the Scribe's own panel, which is shut by
   default — so a person could be in a call being written down and see nothing
   until they opened a drawer. `BRIEF-17` §Q2 asks for a VISIBLE, PERSISTENT
   statement. The room owns the switch now and prints that statement across the
   top for as long as it runs; this component still drives it. */
export function CallScribe({ them, on, setOn }: {
  them: string;
  on: boolean;
  setOn: (f: (v: boolean) => boolean) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [notes, setNotes] = React.useState<string[]>([]);
  const reduced = useReducedMotion();

  /* the notes arrive while it is on, which is what "you can SEE it taking
     notes" means — a panel that only fills when you open it is a transcript */
  React.useEffect(() => {
    if (!on || reduced) return;
    if (notes.length >= NOTES.length) return;
    const t = setTimeout(() => setNotes((n) => NOTES.slice(0, n.length + 1)), 2600);
    return () => clearTimeout(t);
  }, [on, notes.length, reduced]);

  return (
    <div className="scribe" data-open={open ? "" : undefined}>
      <button type="button" className="scribe-tab" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="scribe-mark" aria-hidden data-on={on ? "" : undefined}>
          <Icon name="clerk" size={15} />
        </span>
        <span className="scribe-name">
          <b>The Scribe</b>
          <i>{on ? (notes.length ? `${notes.length} ${notes.length === 1 ? "note" : "notes"}` : "listening") : "off"}</i>
        </span>
        {/* ⛔ THE PULSE IS THE ONLY THING IN THIS ROOM THAT MOVES WHEN NOBODY
            TOUCHES IT, and that is deliberate: it is the one fact a person in a
            call needs at a glance without reading. */}
        {on && !reduced && (
          <motion.span className="scribe-live" aria-hidden
            animate={{ opacity: [0.35, 1, 0.35] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }} />
        )}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div className="scribe-body"
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="scribe-inner">
              <button type="button" className="scribe-switch" data-on={on ? "" : undefined}
                onClick={() => { setOn((v) => !v); if (on) setNotes([]); }} aria-pressed={on}>
                {on ? "Stop taking notes" : "Take notes on this call"}
              </button>

              {/* ⛔ THE NOTICE, AND IT IS THE PART THAT IS NOT HIS TO WAIVE YET.
                  It is not a permission request — nobody is asked and nothing
                  waits. The other side is TOLD, in the room, and can leave.
                  That is the version of his ask that is safe to build before he
                  rules on the consent clause. */}
              {/* the room says it across the top; this says it where the
                  switch is, so the person turning it on reads it too */}
              {on && <span className="scribe-told">{them} can see this is on, the whole time. Nobody was asked; they were told, and they can leave.</span>}

              {notes.length === 0
                ? <span className="scribe-none">{on ? "Listening. Nothing worth writing yet." : "Off. Nothing in this call is being written down."}</span>
                : (
                  <ol className="scribe-notes">
                    {notes.map((n, i) => <li key={i}>{n}</li>)}
                  </ol>
                )}

              <span className="scribe-foot">
                Notes are not the contract. The contract is at <b>/clerk</b>, and nothing here reaches
                it until somebody writes it to the job.
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
