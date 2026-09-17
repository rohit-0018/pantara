"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Btn } from "./prim";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { ago, date } from "@/lib/fmt";
import type { BrickState } from "@/lib/types";

/* MOTION SOURCE · the disclosure collapse.
   An element mounts and unmounts under AnimatePresence, animating height and
   opacity in and out: Motion's exit-animation pattern, motion://examples/react/exit-animation (MotionScore S),
   with `initial`/`animate`/`exit` set as that example sets them. AT REST the
   closed state renders nothing and the open state renders its full height in
   the served markup; the animation is the transition between them and under
   `prefers-reduced-motion` it collapses to an instant swap. */

/* ⛔ §AA1/§AA4 · THE THREE ACTIONS ON A JOB YOU HOLD DID NOTHING.
   Hand back, Hand on and Declare done were bare <Btn> elements with no handler.
   Each one now does what it says, and each is a DECISION WITH A CONSEQUENCE, so
   none fires on a single click: the button asks, and the confirmation names
   what the row will say.

   ⛔ ROUND THREE R3-1 · AND THEN THEY WERE OFFERED ON JOBS WHERE THEY CANNOT
   LEGALLY HAPPEN. The component was handed the code and a boolean and NEVER
   TOLD THE STATE, so it drew the same three buttons on every job the member
   held. Measured on /work?band=owed: fourteen cards whose own StateMark read
   "Both ticked" and whose custody line read "Both of you ticked it", each
   carrying a brand-filled "Declare done" as the brightest thing on the card.
   Confirming it left the card reading "Both ticked" and "declared — waiting on
   their tick" forty pixels apart. Hand back offered to return to the market a
   job both parties had signed off.

   Worse: it was 16 illegal buttons in round two and 42 after round two's own
   fix, because drawing the eleven hidden jobs handed every one of them the
   ungated set. The repair was right and shipped without its second half.

   ⛔ AN ACT THAT CANNOT LEGALLY HAPPEN IS ABSENT, NOT DISABLED. A disabled
   button still teaches a reader that the act exists here. The set is derived
   from the state, on both sides, and where a state has one move left the card
   says what it is waiting on instead of offering three things it cannot do.

   ⛔ ROUND THREE R3-10 · AND THE ISSUED SIDE HAD NO VERBS AT ALL — nineteen
   jobs and £376k with nothing to press. `IssuerActs` is the missing half of
   this tab. */

type Act =
  | "back" | "on" | "done" | "nudge" | "chase-pay" | "evidence"
  | "withdraw" | "reprice" | "chase" | "extend" | "tick" | "dispute" | "repost";

const ASK: Record<Act, { label: string; q: string; note: string; yes: string; done: string; tone?: "brand" }> = {
  back: {
    label: "Hand back", q: "Hand this back?",
    note: "It returns to the market at the price it was posted at, and the row says you held it and returned it. That stays on your record.",
    yes: "Hand it back", done: "handed back — it is open again",
  },
  on: {
    label: "Hand on", q: "Hand this on?",
    note: "An offer the other person has to accept. Until they do, you still hold it and the deadline still runs against you.",
    yes: "Send the offer", done: "offered — waiting on them",
  },
  done: {
    label: "Declare done", q: "Declare it done?",
    note: "This is your tick. The issuer still has to tick before it closes, and neither of you can tick for the other.",
    yes: "Declare done", done: "declared — waiting on their tick", tone: "brand",
  },
  nudge: {
    label: "Ask them to tick", q: "Ask them to tick?",
    note: "It writes into their inbox and it is recorded, so neither of you can later say you were never told. Once a day; after that the control says when you may ask again.",
    yes: "Ask", done: "asked — it is in their inbox",
  },
  "chase-pay": {
    label: "Ask about the money", q: "Ask about the money?",
    note: "The work is closed and the escrow is the issuer's to release. This asks them to, in writing, on the row. It does not move any money and Pantara cannot.",
    yes: "Ask", done: "asked — recorded on the row",
  },
  evidence: {
    label: "Add evidence", q: "Add evidence?",
    note: "It attaches to the dispute, both sides see it, and it cannot be withdrawn once the arbitrator has read it. No automatic check concludes a dispute.",
    yes: "Attach it", done: "attached to the dispute",
  },
  withdraw: {
    label: "Withdraw", q: "Withdraw this job?",
    note: "The consideration you committed releases back to you and the listing leaves the market. A row is written saying you posted it and withdrew it.",
    yes: "Withdraw it", done: "withdrawn — off the market",
  },
  reprice: {
    label: "Reprice", q: "Change the price?",
    note: "The row records both prices, not just the new one, and the market's price signal for the field moves with it. Anybody watching sees that it changed.",
    yes: "Reprice it", done: "repriced — both prices are on the row",
  },
  chase: {
    label: "Chase", q: "Chase the holder?",
    note: "It writes into their inbox and it is recorded. Once a day. Chasing is not a consequence; the deadline is.",
    yes: "Chase", done: "chased — it is in their inbox",
  },
  extend: {
    label: "Extend the deadline", q: "Give them longer?",
    note: "No failure row is written, and both records say you extended and by how much. An extension you grant is a fact about you as much as about them.",
    yes: "Extend it", done: "extended — both records say so", tone: "brand",
  },
  tick: {
    label: "Tick it off", q: "Tick this off?",
    note: "This is the product's central event. Your tick plus theirs closes the job and releases the escrow. You cannot tick for them and they cannot tick for you.",
    yes: "Tick it", done: "ticked — it is closed", tone: "brand",
  },
  dispute: {
    label: "Raise a dispute", q: "Say it was not delivered?",
    note: "The subject has to be a criterion, not a feeling. The money freezes for both of you until a person decides, and no automatic check may conclude it.",
    yes: "Raise it", done: "raised — the money is frozen",
  },
  repost: {
    label: "Post it again", q: "Post this again?",
    note: "A new job at a new code, carrying the criteria of this one. The old row stays exactly as it is — nothing in this product is edited after the fact.",
    yes: "Post it again", done: "posted again at a new code",
  },
};

/** ⛔ The act set, derived from the state, on both sides. */
const HELD_ACTS: Record<BrickState, Act[]> = {
  held: ["back", "on", "done"],
  delivered: ["nudge"],        /* your tick is in; the only move left is to ask for theirs */
  verified: ["chase-pay"],     /* both ticked — the money, not the work, is what is open */
  disputed: ["evidence"],
  settled: [], open: [], expired: [], returned: [],
};
const ISSUER_ACTS: Record<BrickState, Act[]> = {
  open: ["withdraw", "reprice"],
  held: ["chase", "extend"],
  delivered: ["tick", "dispute"],   /* the tick happens HERE, not on another route */
  verified: [],                      /* the money is the move, and it is on /money */
  disputed: ["evidence"],
  settled: [], expired: ["repost"], returned: ["repost"],
};

/** What the card says where the act set is one thing or nothing — because a
 *  state with no verbs still has a fact, and a card with neither is a dead end. */
function standing(state: BrickState, side: "held" | "issued", other: string | null, at: number | undefined): string | null {
  const who = other ? MEMBER_BY_HANDLE[other]?.name.split(" ")[0] ?? other : "the other party";
  const since = at ? ` since ${date(at)}` : "";
  if (side === "held") {
    if (state === "delivered") return `Your tick is in. Waiting on ${who}${since}.`;
    if (state === "verified") return `Both of you ticked. The escrow is ${who}'s to release, and it has been ${at ? ago(at) : "a while"}.`;
    if (state === "disputed") return "A person decides this one. Nothing releases until they do.";
    if (state === "returned") return "It went back to the issuer. Nothing here is yours to move.";
    if (state === "expired") return "The deadline passed without a claim. Only the issuer can post it again.";
  } else {
    if (state === "verified") return `You both ticked. The escrow is yours to release — that happens on the money tab, not here.`;
    if (state === "delivered") return `${who} says it is done${since}. Your tick is the half that closes it.`;
    if (state === "disputed") return "A person decides this one. The money is frozen for both of you.";
  }
  return null;
}

function Acts({ code, acts, note }: { code: string; acts: Act[]; note: string | null }) {
  const reduced = useReducedMotion();
  const [ask, setAsk] = React.useState<Act | null>(null);
  const [did, setDid] = React.useState<string>("");

  if (did) {
    return (
      <div style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap", paddingLeft: 6 }}>
        <span style={{
          display: "inline-flex", alignItems: "center", gap: 7, minHeight: 30, padding: "4px 12px",
          borderRadius: "var(--r-pill)", background: "var(--color-verified-room)", color: "var(--color-verified-deep)",
          fontSize: 12, fontWeight: 650,
        }}>{did}</span>
        <Link href={`/brick/${code}`} style={{ fontSize: 12, color: "var(--color-ink-3)" }}>See the row</Link>
      </div>
    );
  }

  if (!acts.length && !note) return null;

  return (
    <div style={{ display: "grid", gap: 9, paddingLeft: 6 }}>
      {note && (
        <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.45, maxWidth: "58ch" }}>{note}</span>
      )}
      {acts.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {acts.map((a) => (
            <Btn key={a} size="sm" tone={ASK[a].tone} onClick={() => setAsk(ask === a ? null : a)}>{ASK[a].label}</Btn>
          ))}
        </div>
      )}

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

export function WorkActs({
  code, state, transferable, issuer, at,
}: { code: string; state: BrickState; transferable: boolean; issuer: string; at?: number }) {
  /* `Hand on` is only an act where the job was marked transferable when it was
     issued. Elsewhere it is not disabled — it is absent, for the same reason
     every other illegal act is. */
  const acts = HELD_ACTS[state].filter((a) => a !== "on" || transferable);
  return <Acts code={code} acts={acts} note={standing(state, "held", issuer, at)} />;
}

export function IssuerActs({
  code, state, holder, at,
}: { code: string; state: BrickState; holder: string | null; at?: number }) {
  return <Acts code={code} acts={ISSUER_ACTS[state]} note={standing(state, "issued", holder, at)} />;
}
