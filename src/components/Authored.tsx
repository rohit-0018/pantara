"use client";
import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Micro, Fig, Seal, Btn, Chev } from "./prim";
import { NOW, DAY } from "@/lib/taxonomy";
import { date, dateLong } from "@/lib/fmt";
import type { BrickState } from "@/lib/types";

/* MOTION SOURCE · the seal, and the join.
   A seal lands with a spring on scale and rotation and a label fades in beside
   it — Motion's exit-animation pattern for the mount/unmount
   (motion://examples/react/exit-animation, MotionScore S) with the spring
   feedback of motion://examples/react/confetti (MotionScore S) on the seal
   itself. ⛔ A confirmed job reads as confirmed with the animation disabled:
   the seal's resting state is the drawn seal, not its start value. */

/* ── Authored interaction 1 — the seal strike ─────────────────────────────
   A brick reaching `verified` draws its seal. It is bound to the transition,
   so the static mark below plays nothing: a page that was already verified
   before you arrived does not perform. Only VerifyStrike animates, and only
   at the moment the row is written. */

export function SealStrike() {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 24, padding: "0 8px", background: "var(--color-seal-dim)" }}>
      <Seal size={12} />
      <Micro as="span" style={{ color: "var(--color-seal)" }}>Both ticked</Micro>
    </span>
  );
}

export function VerifyStrike({
  code, holder, disabled, reason,
}: { code: string; holder: string; disabled?: boolean; reason?: string }) {
  const [struck, setStruck] = React.useState(false);
  const reduced = useReducedMotion();
  if (struck) {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
        <motion.span
          initial={reduced ? { opacity: 0 } : { scale: 0.8, rotate: -12, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={reduced ? { duration: 0.12 } : { type: "spring", stiffness: 520, damping: 26 }}
          style={{ display: "inline-flex" }}
        >
          <Seal size={15} />
        </motion.span>
        <motion.span
          initial={{ opacity: 0, x: reduced ? 0 : -4 }} animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reduced ? 0.12 : 0.2, delay: reduced ? 0 : 0.09, ease: [0, 0, 0.2, 1] }}
          className="micro" style={{ color: "var(--color-seal)" }}
        >
          Ticked · row written against {code}
        </motion.span>
      </span>
    );
  }
  return (
    <Btn size="sm" onClick={() => setStruck(true)} disabled={disabled} title={reason}>
      {disabled ? "Cannot verify" : "Confirm delivery"}
    </Btn>
  );
}

/* ── Authored interaction 4 — the committed future ────────────────────────
   My Work objective 2: what happens if the member does nothing, and how long
   remains. It prints in full on the nearest row and sits behind a handle
   reading "if you do nothing" everywhere else. Fourteen days is the default
   where agreed terms are absent, and the handle says so. */

export function Committed({
  brick, viewer, alwaysOpen, compactMode,
}: {
  brick: { code: string; deadline: number; state: BrickState; holder: string | null; issuer: string; transferable: boolean };
  viewer: string;
  alwaysOpen?: boolean;
  compactMode?: boolean;
}) {
  const [open, setOpen] = React.useState(!!alwaysOpen);
  const reduced = useReducedMotion();
  const days = Math.round((brick.deadline - NOW) / DAY);
  const overdue = days < 0;
  const held = brick.holder === viewer;
  const AGREED_TERMS_PRESENT = false;      /* no agreed-terms column on the brick */
  const grace = AGREED_TERMS_PRESENT ? 0 : 14;

  const consequence =
    brick.state === "verified" || brick.state === "settled"
      ? "Nothing. This is finished and the row is on both records."
      : brick.state === "disputed"
      ? "Nothing releases. A person decides, and until they do the held consideration stays held."
      : brick.state === "expired"
      ? "It already happened: the deadline passed unclaimed and the brick returned to the Market."
      : held
      ? overdue
        ? `It returns to the Market on ${dateLong(brick.deadline + grace * DAY)} and a failure row is written against your record.`
        : `It returns to the Market on ${dateLong(brick.deadline + grace * DAY)}. Your hold lapses and a failure row is written.`
      : brick.holder
      ? `${brick.holder} holds it. If they do nothing it returns to the Market on ${dateLong(brick.deadline + grace * DAY)}.`
      /* §AA4 · this said "returns to you" on every unclaimed job, including
         ones somebody else issued, and called the money held on a listing
         nobody has taken. Both are now conditioned on who is reading it. */
      : brick.issuer === viewer
      ? `Nobody has taken it. It expires on ${dateLong(brick.deadline)} and the consideration you committed is released back to you.`
      : `Nobody has taken it. It expires on ${dateLong(brick.deadline)} and the consideration returns to ${brick.issuer}.`;

  const arithmetic = [
    ["Deadline on the brick", dateLong(brick.deadline)],
    ["The record's present", dateLong(NOW)],
    ...(["verified", "settled"].includes(brick.state)
      ? []                     /* a closed job has no days remaining and no days past */
      : [[overdue ? "Days past" : "Days remaining", String(Math.abs(days))]]),
    ["Grace after the deadline", AGREED_TERMS_PRESENT ? "from the agreed terms" : `${grace} days — the default, because no agreed terms exist on this brick`],
    ["Returns to the Market", dateLong(brick.deadline + grace * DAY)],
  ];

  if (alwaysOpen || compactMode === false) {
    return (
      <div style={{ display: "grid", gap: 8 }}>
        <span style={{ fontSize: 13, lineHeight: 1.5 }}>{consequence}</span>
        <Arithmetic rows={arithmetic} />
      </div>
    );
  }

  /* ⛔ ROUND THREE R3-9 · A COUNTDOWN ON A CLOSED JOB, UP TO 1 002 DAYS.
     Every "Both ticked" card rendered `If you do nothing · 1002d over`, and
     nothing happens if you do nothing — both of you already ticked. Fourteen
     instances. The clock is only a clock while a clock is running: on a closed,
     disputed or expired job the control keeps its arithmetic, because the dates
     are still true and still worth reading, and drops the figure that claims
     something is counting down. */
  const running = !["verified", "settled", "disputed", "expired", "returned"].includes(brick.state);
  const LABEL = running ? "If you do nothing"
    : brick.state === "disputed" ? "What is frozen, and since when"
    : "The dates on this one";

  return (
    <div style={{ display: "grid", gap: 6 }}>
      <button type="button"
        onClick={() => setOpen((o) => !o)}
        style={{ display: "inline-flex", alignItems: "center", gap: 6, width: "fit-content" }}
        aria-expanded={open}
      >
        <span style={{ color: "var(--color-ink-3)", display: "inline-flex" }}><Chev open={open} /></span>
        <Micro as="span" style={{ color: "var(--color-ink-2)", textDecoration: "underline", textUnderlineOffset: 3, textDecorationColor: "var(--color-line)" }}>
          {LABEL}
        </Micro>
        {running && (
          <span className="fig" style={{ fontSize: 11.5, color: overdue ? "var(--color-ink)" : "var(--color-ink-3)" }}>
            {overdue ? `${Math.abs(days)}d over` : `${days}d`}
          </span>
        )}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.2, ease: [0.4, 0, 0.2, 1] }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ display: "grid", gap: 8, paddingTop: 2 }}>
              <span style={{ fontSize: 13, lineHeight: 1.5 }}>{consequence}</span>
              <Arithmetic rows={arithmetic} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Arithmetic({ rows }: { rows: string[][] }) {
  return (
    <div style={{ border: "1px solid var(--color-line)", background: "var(--color-sunk)" }}>
      {rows.map(([k, v], i) => (
        <div key={k} style={{
          /* An `auto` value track does not shrink, so a long value walks out of
             the box and over its own label. Both sides may shrink; the value
             takes what is left and wraps. */
          display: "flex", gap: 12, alignItems: "baseline", justifyContent: "space-between",
          padding: "5px 9px", borderBottom: i < rows.length - 1 ? "1px solid var(--color-line-2)" : undefined,
        }}>
          <Micro as="span" style={{ color: "var(--color-ink-3)", flex: "0 1 auto", minWidth: 0 }}>{k}</Micro>
          <span className="fig" style={{ fontSize: 11.5, textAlign: "right", flex: "1 1 auto", minWidth: 0 }}>{v}</span>
        </div>
      ))}
    </div>
  );
}

/* ── Authored interaction 3 — the join flash ──────────────────────────────
   Wire objective 13. When a settlement row lands that names an instrument a
   brick on screen already carries, that brick's price cell flashes a hairline
   underline. The join is exact and fails silently: no keyword matching, and
   nothing is drawn when the closed set does not contain the instrument. */

export function JoinFlash({
  children, joined, label,
}: { children: React.ReactNode; joined: boolean; label?: string }) {
  const reduced = useReducedMotion();
  return (
    <span
      title={joined ? label : undefined}
      style={{
        display: "inline-block", position: "relative",
        ...(joined && !reduced ? { animation: "join-flash 1800ms cubic-bezier(0.4,0,1,1) 1" } : {}),
        ...(joined && reduced ? { boxShadow: "inset 0 -2px 0 0 var(--color-seal)" } : {}),
      }}
    >{children}</span>
  );
}
