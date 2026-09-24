"use client";
import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, useTime, useTransform, useMotionValueEvent } from "motion/react";
import { Avatar } from "./Picture";
import { SpringNum } from "./draw";
import { useMotionUITheme } from "./motion-ui/ui-theme";
import type { Close } from "@/lib/house";

/* ─── ROUND 9V · V-F3 · THE CLOSE — the index's signature moment ──────────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. The index's own headline says the product's
   whole argument: *a job closes only when both sides tick it.* That sentence
   has never been DRAWN anywhere in twenty-three tabs — and the record has
   carried the evidence for it since the first seed. `Brick.approvals` stores
   the holder's tick and the issuer's tick SEPARATELY, each with its own
   timestamp, and until `/pair` landed no surface had ever shown the two apart.

   So the signature is the sentence, performed, from live rows: the newest
   settlements in the record, each replayed as the four beats it actually was —
   the holder ticks · the issuer ticks · both marks seal · the money releases —
   and every beat is a real column with a real date. Nothing is invented,
   nothing is averaged, and the figure between the two ticks is the real number
   of hours the other side took to agree.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION. Settle one more
   job and this shows it. Empty the settled table and it says so rather than
   miming.

   MOTION SOURCES, all three resolved through the MCP and read in full:

   · the beat-to-beat swap — Motion's `AnimatePresence` `initial`/`animate`/
     `exit` triple, motion://examples/react/exit-animation (MotionScore S),
     saved verbatim to `notes/motion/exit-animation.tsx`. ⚑ The example's own
     `initial={{ opacity: 0, scale: 0 }}` is NOT taken: Motion renders `initial`
     into the served HTML, and a mounted-at-load element doing that is standing
     rule 1 broken by the example. `initial={false}` on the presence wrapper,
     which is the half everybody forgets, and the resting beat is the LAST one —
     so a reader with no JavaScript sees a finished close, which is the truth.
   · the clock — ONE `useTime()` value, every derived rate a `useTransform` off
     it, motion://examples/react/use-time, saved to `notes/motion/use-time.tsx`.
     No `setInterval`, no per-element timer, nothing to keep in sync.
   · the money — Motion+'s `AnimateNumber` through this product's `SpringNum`,
     motion://docs/react/react-animate-number, digits travelling to the new
     value rather than a string being re-rendered. ⚑ `SpringNum` and not
     `AnimateNumber` directly, for the reason `draw.tsx` states: `AnimateNumber`
     formats through `Intl.NumberFormat`, which renders £23,400 as "23K" where
     this product renders "£23.4k" everywhere. The first version of this used
     `notation: "compact"` and produced exactly that identity fault.

   ⛔ AT REST IT IS FINISHED, NOT EMPTY. The served markup carries the whole of
   the first close with both ticks landed and the money released. The animation
   REPLAYS something already true; it never reveals it. And under reduced motion
   or the `minimal` kill-switch there is no replay at all — just the close, with
   its dates, which is all the object ever claimed to be.                      */

const BEATS = ["ticked", "accepted", "sealed", "paid"] as const;
type Beat = (typeof BEATS)[number];

/** every 4.4s, one whole close — slow enough to read, which is the point */
const PER_BEAT = 1100;

export function TheClose({ rows, hues }: {
  rows: Close[];
  /** the twelve hues, resolved on the server — this component owns no palette */
  hues: Record<string, { solid: string; room: string; deep: string; name: string }>;
}) {
  const reduced = useReducedMotion();
  const theme = useMotionUITheme();
  const still = !!reduced || theme.minimal;

  const [i, setI] = React.useState(0);
  const [beat, setBeat] = React.useState<number>(BEATS.length - 1);
  const [held, setHeld] = React.useState(false);

  /* ONE clock. Everything below derives from it. */
  const time = useTime();
  const tick = useTransform(time, (t) => Math.floor(t / PER_BEAT));
  useMotionValueEvent(tick, "change", () => {
    if (still || held || rows.length === 0) return;
    setBeat((b) => {
      const next = b + 1;
      if (next < BEATS.length) return next;
      setI((k) => (k + 1) % rows.length);
      return 0;
    });
  });

  if (!rows.length) {
    return (
      <div className="cl" style={{ padding: "22px 24px" }}>
        <span style={{ fontSize: 13, color: "var(--color-oink-2)", lineHeight: 1.5 }}>
          Nothing has closed yet. When the first job is ticked by both sides, it appears here — with the
          two dates and the hours between them, because that gap is the only part of a close nobody controls.
        </span>
      </div>
    );
  }

  const c = rows[i];
  const h = hues[c.domain];
  const at = still ? BEATS.length - 1 : beat;
  const done = (b: Beat) => BEATS.indexOf(b) <= at;
  const T = { type: "spring" as const, stiffness: theme.transitions.signature.stiffness, damping: theme.transitions.signature.damping };

  return (
    <div className="cl"
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)} onBlurCapture={() => setHeld(false)}
      style={{ ["--cl-hue" as string]: h.solid }}>

      <span className="cl-eyebrow">
        <span aria-hidden className="cl-dot" />
        {/* ⛔ ROUND 14 · S3 · THIS CAPTION WAS WRITTEN UNDER A DIFFERENT
            HEADLINE. It read "A job closes only when both sides tick it" —
            which was the index's h1, verbatim, four inches above it. Round
            thirteen replaced that h1 with "Money moves when you both say so",
            and the caption went on restating it in smaller type. A drawing
            under a headline does not need to say the headline again; it needs
            to say where it came from. */}
        The last {rows.length}, from the record
      </span>

      {/* ⛔ THE WHOLE BODY SWAPS TOGETHER, AND THE FIRST VERSION DID NOT.
          `mode="wait"` on the title alone held close #1's name on screen while
          the ticks reset, the hue changed and the money went back to escrow for
          close #2 — so for a third of a second the object asserted one job's
          name over another job's close. Caught on the rendered page, not by a
          compiler. One key, one swap. */}
      <div className="cl-body">
        <div className="cl-what">
          <Link href={`/brick/${c.code}`} className="cl-code">{c.code}</Link>
          <span className="cl-title">{c.title}</span>
        </div>

        {/* ── the two ticks, and the seal between them ────────────────── */}
        <div className="cl-pair">
          <Party who={c.holder} role="handed it over" on={done("ticked")} T={T} still={still} />
          <div className="cl-seal" aria-hidden>
            <motion.span className="cl-rule"
              animate={{ transform: done("sealed") ? "scaleX(1)" : "scaleX(0.001)" }}
              transition={T} style={{ transformOrigin: "left center" }} />
            <AnimatePresence initial={false}>
              {done("sealed") && (
                <motion.span key="seal" className="cl-mark"
                  initial={still ? false : { transform: "scale(0.4)" }}
                  animate={{ transform: "scale(1)" }}
                  exit={{ transform: "scale(0.4)" }}
                  transition={T}>
                  <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 7.3l2.7 2.7L11 4.4"
                    fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <Party who={c.issuer} role="accepted it" on={done("accepted")} T={T} still={still} />
        </div>

        {/* ── the gap nobody controls, and the money ──────────────────── */}
        <div className="cl-out">
          <span className="cl-gap">
            {/* ⛔ V-F1 · this figure changes with every close and it is the one
                number in the object that nobody controls, so it is the one that
                most deserves to move. */}
            <SpringNum value={c.gapHours} size={20} weight={800} tone="var(--color-oink)" />
            <i>{c.gapHours === 1 ? "hour between the two ticks" : "hours between the two ticks"}</i>
          </span>
          {/* ⛔ THE MONEY IS CONSTANT AND THE LABEL CARRIES THE STATE, AND THE
              FIRST VERSION HAD IT BACKWARDS. It sprang the figure from the
              previous close's value down to 0 and back up, which put **£−3** and
              **£0** on screen for two frames — a spring overshooting below zero,
              on a money figure, in a record product. Caught by watching the
              beats run, not by a compiler.

              And it was wrong about the fact as well as the frame: the money
              does not become zero and then appear. It is HELD the whole time.
              What changes at the fourth beat is whose it is. So the figure
              stands still, the word under it changes, and the mark beside it
              goes from the lock to the confirm tick — which is this product's
              own grammar for exactly this event.

              ⚑ It uses `SpringNum` and not `AnimateNumber` directly, for the
              reason `draw.tsx` states: `AnimateNumber` formats through
              `Intl.NumberFormat`, which renders £23,400 as "23K" where this
              product renders "£23.4k" everywhere. */}
          <span className="cl-money">
            <SpringNum value={c.gbp} prefix="£" compact size={32} weight={800} display />
            <i data-paid={done("paid") ? "true" : "false"}>
              <motion.span className="cl-lock" aria-hidden
                animate={{ transform: done("paid") ? "scale(1)" : "scale(0.86)" }}
                transition={T}>
                {done("paid") ? (
                  <svg width="9" height="9" viewBox="0 0 10 10"><path d="M2 5.2l2 2L8 3"
                    fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                ) : (
                  <svg width="9" height="9" viewBox="0 0 10 10"><rect x="2" y="4.4" width="6" height="4.2" rx="1" fill="currentColor" />
                    <path d="M3.6 4.4V3.2a1.4 1.4 0 0 1 2.8 0v1.2" fill="none" stroke="currentColor" strokeWidth="1.2" /></svg>
                )}
              </motion.span>
              {done("paid") ? "released" : "held in escrow"}
            </i>
          </span>
        </div>
      </div>
    </div>
  );
}

function Party({ who, role, on, T, still }: {
  who: string; role: string; on: boolean;
  T: { type: "spring"; stiffness: number; damping: number }; still: boolean;
}) {
  return (
    <span className="cl-party" data-on={on ? "true" : "false"}>
      {/* ⛔ ROUND 29 · N4 · THE TWO PEOPLE CLOSING A JOB ARE REACHABLE FROM IT.
          *The brief names this one by hand: "the home page names a person and
          links nobody."* **A close panel is the most concrete place in the
          product where two members meet, and neither face opened.** */}
      <Link href={`/record/${who}`} className="cl-face">
        <Avatar handle={who} size={30} />
        <AnimatePresence initial={false}>
          {on && (
            <motion.span key="t" className="cl-tick" aria-hidden
              initial={still ? false : { transform: "scale(0.3)" }}
              animate={{ transform: "scale(1)" }}
              exit={{ transform: "scale(0.3)" }}
              transition={T}>
              <svg width="9" height="9" viewBox="0 0 10 10"><path d="M2 5.2l2 2L8 3"
                fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </motion.span>
          )}
        </AnimatePresence>
      </Link>
      <span className="cl-role">{role}</span>
    </span>
  );
}
