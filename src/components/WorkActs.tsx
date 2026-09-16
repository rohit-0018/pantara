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

/* ⛔ §AA1/§AA4 · THE THREE ACTIONS ON A JOB YOU HOLD DID NOTHING.

   Hand back, Hand on and Declare done were bare <Btn> elements with no handler
   — seventy-two of them across My Work, and they are the only way to act on
   work in the product. The sibling "Open it" on the same row was a real link,
   which is how it went unnoticed.

   Each one now does what it says, and each one is a DECISION WITH A
   CONSEQUENCE, so none of them fires on a single click: the button asks, and
   the confirmation names what the row will say. That is the same rule the
   Approve tick already follows — an act that changes somebody else's position
   is never one click away. */

type Act = "back" | "on" | "done";

const ASK: Record<Act, { q: string; note: string; yes: string; done: string; tone?: "brand" }> = {
  back: {
    q: "Hand this back?",
    note: "It returns to the market at the price it was posted at, and the row says you held it and returned it. That stays on your record.",
    yes: "Hand it back",
    done: "handed back — it is open again",
  },
  on: {
    q: "Hand this on?",
    note: "An offer the other person has to accept. Until they do, you still hold it and the deadline still runs against you.",
    yes: "Send the offer",
    done: "offered — waiting on them",
  },
  done: {
    q: "Declare it done?",
    note: "This is your tick. The issuer still has to tick before it closes, and neither of you can tick for the other.",
    yes: "Declare done",
    done: "declared — waiting on their tick",
    tone: "brand",
  },
};

export function WorkActs({ code, transferable }: { code: string; transferable: boolean }) {
  const reduced = useReducedMotion();
  const [ask, setAsk] = React.useState<Act | null>(null);
  const [did, setDid] = React.useState<string>("");

  if (did) {
    return (
      <div style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap", paddingLeft: 6 }}>
        <span style={{
          display: "inline-flex", alignItems: "center", gap: 7, height: 30, padding: "0 12px",
          borderRadius: "var(--r-pill)", background: "var(--color-verified-room)", color: "var(--color-verified-deep)",
          fontSize: 12, fontWeight: 650,
        }}>{did}</span>
        <Link href={`/brick/${code}`} style={{ fontSize: 12, color: "var(--color-ink-3)" }}>See the row</Link>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 9, paddingLeft: 6 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Btn size="sm" onClick={() => setAsk(ask === "back" ? null : "back")}>Hand back</Btn>
        <Btn size="sm" disabled={!transferable} onClick={() => setAsk(ask === "on" ? null : "on")}
          title={transferable ? "An offer the recipient has to accept" : "Not marked transferable when it was issued"}>Hand on</Btn>
        <Btn size="sm" tone="brand" onClick={() => setAsk(ask === "done" ? null : "done")}>Declare done</Btn>
      </div>

      <AnimatePresence initial={false}>
        {ask && (
          <motion.div
            initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.26, 0.02, 0.23, 0.94] }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ display: "grid", gap: 9, padding: 13, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
              <span style={{ fontSize: 13.5, fontWeight: 700 }}>{ASK[ask].q}</span>
              <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{ASK[ask].note}</span>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Btn size="sm" tone={ASK[ask].tone ?? "solid"} onClick={() => { setDid(ASK[ask!].done); setAsk(null); }}>
                  {ASK[ask].yes}
                </Btn>
                <Btn size="sm" onClick={() => setAsk(null)}>Not yet</Btn>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
