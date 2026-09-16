"use client";
import * as React from "react";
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

type Kind = "says" | "asks" | "decides";

export function ActBtn({
  label, done, kind = "says", tone = "ghost", size = "sm", ask, placeholder, full,
}: {
  label: string;
  /** what the surface says afterwards, as a sentence about the row */
  done: string;
  kind?: Kind;
  tone?: "ghost" | "solid" | "brand" | "quiet" | "danger";
  size?: "sm" | "md" | "lg";
  /** the question, for a decides act */
  ask?: string;
  placeholder?: string;
  full?: boolean;
}) {
  const reduced = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const [v, setV] = React.useState("");
  const [did, setDid] = React.useState("");

  if (did) {
    return (
      <span style={{
        display: "inline-flex", alignItems: "center", gap: 8, minHeight: 30, padding: "5px 12px",
        borderRadius: "var(--r-pill)", background: "var(--color-verified-room)", color: "var(--color-verified-deep)",
        fontSize: 12, fontWeight: 650, maxWidth: "100%",
      }}>{did}</span>
    );
  }

  const commit = () => {
    setDid(kind === "asks" && v.trim() ? `${done} — “${v.trim()}”` : done);
    setOpen(false);
  };

  return (
    <span style={{ display: "grid", gap: 8, width: full ? "100%" : undefined }}>
      <Btn tone={tone} size={size} full={full}
        onClick={() => (kind === "says" ? commit() : setOpen((o) => !o))}>
        {label}
      </Btn>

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
              {ask && <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{ask}</span>}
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
                  disabled={kind === "asks" && v.trim().length < 2}
                  onClick={commit}>{kind === "decides" ? "Yes, do it" : "Send it"}</Btn>
                <Btn size="sm" onClick={() => setOpen(false)}>Not now</Btn>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}
