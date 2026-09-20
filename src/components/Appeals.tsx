"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Label, MemberName } from "./prim";
import {
  type Appeal, type Decision, type Verdict, APPEAL_DAYS,
  readAppeals, writeAppeals,
} from "@/lib/appeal";

/* ─── ROUND 15 · §M8 · THE APPEAL, ON THE SURFACE ───────────────────────────

   `lib/appeal.ts` carries why this could not be built until the appeal came
   out of the report's outcome enum. This is what a member reads.

   ⛔ THE WINDOW IS ON EVERY ROW, DECIDED OR NOT, MINE OR NOT. `/trust` said
   "one appeal, to a different reviewer" as a sentence under one dispute card,
   which told a reader the rule exists and nothing about whether it still
   applies to them. A window is only a window if you can see how much of it is
   left, so each decision states its own: days remaining and the date it shuts,
   or how long ago it shut.

   ⛔ AND THE REFUSAL NAMES ITS CLAUSE, which is this product's rule everywhere
   else and was missing here — but only where there is something to refuse.
   Two of the objective's three conditions are about the reader: you have spent
   your one, or the window has shut. Those get the clause and what would clear
   it, including when nothing would. The third, "this landed on somebody else",
   is the RESTING STATE of every row a reader is not party to, and the rendered
   page made the difference obvious: eight rows in a column all reading "it is
   theirs to appeal / nothing you can do clears this". That is `BRIEF-14`'s rule
   in a new place — applied to every member of a set it distinguishes nothing —
   so it is one short line naming who may appeal and by when.

   MOTION SOURCE · Motion's exit-animation pattern, motion://examples/react/
   exit-animation (MotionScore S) — the same disclosure collapse the rest of
   this round uses, so a confirmation opens in place rather than arriving from
   somewhere. AT REST every row renders complete with its window and its
   verdict in the served markup; nothing here waits for a press to be legible.

   ⚑ AND THE ONE THING THE SIGNED-IN ACCOUNT CANNOT DO IS SAID IN THE HEADING
   rather than left for somebody to discover. She is the subject of none of
   these eight decisions, so the rule states the count out loud: "none of these
   landed on you, so none of them is yours to appeal." A member reading a
   surface full of controls they cannot press deserves to be told why once, at
   the top, rather than eight times down the page. */

export function Appeals({
  decisions, verdicts, seeded, me,
}: {
  decisions: Decision[];
  /** computed on the server, so the resting page already knows every answer */
  verdicts: Record<string, Verdict>;
  seeded: Appeal[];
  me: string;
}) {
  const reduced = useReducedMotion();
  const [mine, setMine] = React.useState<Appeal[]>([]);
  const [open, setOpen] = React.useState<string | null>(null);
  const [grounds, setGrounds] = React.useState("");

  React.useEffect(() => { setMine(readAppeals()); }, []);

  const all = [...seeded, ...mine];
  const yours = decisions.filter((d) => d.subject === me).length;

  const raise = (d: Decision, reviewer: string) => {
    const next: Appeal = {
      id: `ap-${d.id}`, against: d.id, by: me, at: Date.now(), reviewer,
      grounds: grounds.trim() || undefined,
    };
    const list = [...mine.filter((a) => a.against !== d.id), next];
    setMine(list); writeAppeals(list);
    setOpen(null); setGrounds("");
  };

  return (
    <section id="appeals" className="ap-sec">
      <Label>Appeals</Label>
      <span className="ap-rule">
        One appeal each, {APPEAL_DAYS} days from the decision, and it never goes back to the person who
        made it. {yours === 0
          ? "None of these landed on you, so none of them is yours to appeal."
          : `${yours} of these landed on you.`}
      </span>

      <div className="ap-list">
        {decisions.map((d) => {
          const v = verdicts[d.id];
          const had = all.find((a) => a.against === d.id);
          return (
            <div key={d.id} className="ap-row" data-appeal={d.id}>
              <div className="ap-head">
                <Link href={d.where}><b>{d.what}</b></Link>
                <span className={v.window.open ? "ap-win" : "ap-win ap-shut"}>
                  {v.window.open
                    ? `${v.window.daysLeft} ${v.window.daysLeft === 1 ? "day" : "days"} left, shuts ${new Date(v.window.closesAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`
                    : `shut ${Math.abs(v.window.daysLeft)} ${Math.abs(v.window.daysLeft) === 1 ? "day" : "days"} ago`}
                </span>
              </div>
              <span className="ap-who">
                <MemberName handle={d.subject} size={13} squareSize={20} /> carried it ·{" "}
                <MemberName handle={d.decidedBy} size={13} squareSize={20} /> decided it
              </span>

              {had ? (
                <div className="ap-had">
                  <span>
                    Appealed {Math.max(1, Math.round((had.at - d.at) / 86_400_000))} days after the decision.{" "}
                    <MemberName handle={had.reviewer} size={13} squareSize={20} /> has it — no party to this, and
                    not the person who decided it.
                  </span>
                  {had.grounds && <i>&ldquo;{had.grounds}&rdquo;</i>}
                </div>
              ) : v.can ? (
                <div className="ap-can">
                  <button type="button" className="ap-go" onClick={() => setOpen(open === d.id ? null : d.id)}>
                    Appeal it
                  </button>
                  <AnimatePresence initial={false}>
                    {open === d.id && (
                      <motion.div
                        initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.24, ease: [0.26, 0.02, 0.23, 0.94] }}
                        style={{ overflow: "hidden" }}
                      >
                        <div className="ap-ask">
                          <span>
                            This is the only one. <MemberName handle={v.reviewer} size={13} squareSize={20} /> would
                            read it, who decided nothing here and is no party to it. You have {v.window.daysLeft}{" "}
                            {v.window.daysLeft === 1 ? "day" : "days"}.
                          </span>
                          <textarea value={grounds} onChange={(e) => setGrounds(e.target.value)} rows={2}
                            aria-label="Your grounds" placeholder="What the decision got wrong, in a line" />
                          <div className="ap-btns">
                            <button type="button" className="ap-yes" disabled={grounds.trim().length < 3}
                              onClick={() => raise(d, v.reviewer)}>Send it</button>
                            <button type="button" className="ap-no" onClick={() => setOpen(null)}>Not now</button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : v.kind === "theirs" ? (
                /* ⚑ AND NO NAME HERE, BECAUSE THE ROW ABOVE ALREADY CARRIES IT.
                   The first cut rendered the avatar and the full name a second
                   time, four inches under the first, on all eight rows. */
                <span className="ap-theirs">
                  {v.window.open
                    ? `Theirs to appeal, by ${new Date(v.window.closesAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.`
                    : "Theirs to appeal, and the window has shut."}
                </span>
              ) : (
                <div className="ap-no-go">
                  <b>{v.why}</b>
                  <span>{v.clears}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
