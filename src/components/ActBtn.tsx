"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Btn } from "./prim";

/* MOTION SOURCE · the disclosure collapse.
   An element mounts and unmounts under AnimatePresence, animating height and
   opacity in and out: Motion's exit-animation pattern, motion://examples/react/exit-animation (MotionScore S),
   with `initial`/`animate`/`exit` set as that example sets them. AT REST the
   closed state renders nothing and the open state renders its full height in
   the served markup; the animation is the transition between them and under
   `prefers-reduced-motion` it collapses to an instant swap. */

/* ⛔ THE SEVENTEEN BUTTONS THAT DID NOTHING.

   Walk rule 13 counted 180 dead controls; most were facts rendered as chips and
   are now spans. These seventeen were the real ones — Send, Create the room, Ask
   for an introduction, Accept, Decline, Admit, Refuse, Join. Labelled acts, on
   six surfaces, with no handler behind any of them.

   They are not all the same weight, so this is not one button: a `says` act
   simply writes and shows what it wrote; an `asks` act needs a line first; a
   `decides` act asks before it commits, because it changes somebody else's
   position and those are never one click away. That is the rule the Approve
   tick and My Work already follow, and it is now the only way to add a control
   that does something. */

/* ⛔ ROUND THREE · A CONTROL THAT LIES IS WORSE THAN A DEAD ONE.

   This component had no callback and could not change anything outside its own
   subtree, and it rendered confident past-tense sentences anyway. On `/clerk`
   the pill read "Accepted — the version moved and the signatures are cleared"
   and, measured immediately after: version still 3, the signature row still
   there, the clause still saying 30 days when the proposal said 60, the page
   height identical to the pixel. On the Intake door it read "Posted — it is on
   the Market as a Legal brick" with `location.href` unchanged.

   Round two of this commission replaced two CRASHING buttons with this, and
   called it a fix. It made them quieter, not truer. `walk` rule 13 could not
   see it because rule 13 looks for a control with no handler and this has one.

   ⛔ SO AN `ActBtn` NOW DECLARES, STRUCTURALLY, WHICH OF TWO THINGS IT IS:

     `onAct`   — the surface changes. The callback fires with the typed note and
                 the caller moves the thing the copy says moved.
     `records` — it changes nothing, and it SAYS so. The pill reads as a
                 statement about the request rather than about the world.

   One or the other, never neither. `scripts/act.mjs` fails the build for an
   `ActBtn` that declares nothing, which is the rule that would have caught the
   Clerk. */

type Kind = "says" | "asks" | "decides";

export function ActBtn({
  label, done, kind = "says", tone = "ghost", size = "sm", ask, placeholder, full, doneHref,
  act, onAct, records,
}: {
  label: string;
  /** what the surface says afterwards, as a sentence about the row */
  done: string;
  /** ⛔ ROUND ELEVEN · N2 · WHERE THE THING THAT WAS JUST WRITTEN CAN BE READ.
   *  `FOUND-NOT-FIXED.md` 2: *"the Inbox has a card whose natural target does
   *  not exist, and `Book a call` writes a row nobody can open."* The target
   *  exists now, so the confirmation can be a door instead of a sentence
   *  about somewhere else. */
  doneHref?: string;
  kind?: Kind;
  tone?: "ghost" | "solid" | "brand" | "quiet" | "danger";
  size?: "sm" | "md" | "lg";
  /** the question, for a decides act */
  ask?: string;
  placeholder?: string;
  full?: boolean;
  /** ⛔ ROUND 23 · G1 · THE SEAM. A named act from `src/server/acts/` — one
   *  file, one server action, one statement, the viewer read from the session
   *  and never passed. **The pill reads the act's OWN sentence**, because the
   *  act returns what the surface should now show; a refusal keeps the member's
   *  words in the box and renders nothing as if it had happened.
   *  ⚑ `act`, `onAct` and `records` are three different claims and `npm run
   *  act` fails a button that makes more than one of them. */
  act?: (note: string) => Promise<{ ok: boolean; says: string; href?: string }>;
  /** ⛔ the surface changes. Fires with the typed note, or "" for says/decides. */
  onAct?: (note: string) => void;
  /** ⛔ nothing outside this button changes, and the pill says only that the
      request was written. Name what it was written to. */
  records?: string;
}) {
  const reduced = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const [v, setV] = React.useState("");
  const [did, setDid] = React.useState("");
  /* ⛔ ROUND 23 · G1 · a write that can be refused needs somewhere to say so,
     and a write that is in flight needs to say that too. */
  const [busy, setBusy] = React.useState(false);
  const [refused, setRefused] = React.useState<string | null>(null);
  const [href, setHref] = React.useState<string | undefined>(undefined);

  if (did) {
    /* a recorded request is not a confirmed change, and the two do not get the
       same colour: Confirm green means both parties ticked. */
    const moved = !!onAct || !!act;
    return (
      <span style={{
        display: "inline-flex", alignItems: "center", gap: 8, minHeight: 30, padding: "5px 12px",
        borderRadius: "var(--r-pill)",
        background: moved ? "var(--color-verified-room)" : "var(--color-sunk)",
        color: moved ? "var(--color-verified-deep)" : "var(--color-ink-2)",
        fontSize: 11.5, fontWeight: 650, maxWidth: "100%",
      }}>
        {did}
        {(href ?? doneHref) && <Link href={(href ?? doneHref)!} style={{ textDecoration: "underline", flex: "0 0 auto" }}>Open it</Link>}
      </span>
    );
  }

  const commit = async () => {
    const note = v.trim();
    /* ⛔ THE ACT IS THE TRUTH AND THE COPY FOLLOWS IT. `done` is what the
       surface HOPED to say; the act says what actually happened, because it is
       the thing that knows. */
    if (act) {
      setBusy(true); setRefused(null);
      const out = await act(note).catch(() => null);
      setBusy(false);
      if (!out || !out.ok) {
        setRefused(out?.says ?? "The record could not be reached — nothing moved and your words are still here.");
        return;   /* the note stays in the box */
      }
      setHref(out.href);
      setDid(out.says);
      setOpen(false);
      return;
    }
    /* ⛔ THE COPY IS BOUND TO WHAT ACTUALLY HAPPENS. A button that only records
       does not get to describe a change it did not make. */
    setDid(
      onAct
        ? (kind === "asks" && note ? `${done} — “${note}”` : done)
        : `Written to ${records} — nothing has moved yet${kind === "asks" && note ? `: “${note}”` : ""}`,
    );
    onAct?.(note);
    setOpen(false);
  };

  return (
    <span style={{ display: "grid", gap: 8, width: full ? "100%" : undefined }}>
      <Btn tone={tone} size={size} full={full} disabled={busy}
        onClick={() => (kind === "says" ? void commit() : setOpen((o) => !o))}>
        {busy ? "Writing…" : label}
      </Btn>
      {refused && <span className="cmp-refused">{refused}</span>}

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.26, 0.02, 0.23, 0.94] }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ display: "grid", gap: 9, padding: 12, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
              {ask && <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{ask}</span>}
              {kind === "asks" && (
                <textarea value={v} onChange={(e) => setV(e.target.value)} rows={2} aria-label={label}
                  placeholder={placeholder ?? "One line is enough"}
                  style={{
                    width: "100%", resize: "vertical", minHeight: 54, padding: "9px 11px",
                    borderRadius: "var(--r-xs)", background: "var(--color-surface)",
                    fontSize: 13, lineHeight: 1.45, color: "var(--color-ink)",
                  }} />
              )}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Btn size="sm" tone={tone === "ghost" ? "solid" : tone}
                  disabled={busy || (kind === "asks" && v.trim().length < 2)}
                  onClick={() => void commit()}>
                  {busy ? "Writing…" : kind === "decides" ? "Yes, do it" : "Send it"}</Btn>
                <Btn size="sm" onClick={() => setOpen(false)}>Not now</Btn>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}
