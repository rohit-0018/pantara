"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Btn } from "./prim";
import { MEMBER_BY_HANDLE, ACTIVE } from "@/lib/seed";
import { ago, date } from "@/lib/fmt";
import type { BrickState } from "@/lib/types";

/** Who a job may be handed to: anybody active who is not you. */
/* ⛔ ROUND 26 · K4 · the pool a job can be handed to is "anybody but the
   holder", and the holder is filtered at the point of use below — this list is
   just the active members. */
const CANDIDATES = ACTIVE.map((m) => m.handle).slice(0, 40);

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

/* ⛔ ROUND THREE R3-15 · `HAND ON` SENT AN OFFER TO NOBODY. Measured in the
   open panel: 0 inputs, 0 selects, 0 textareas, 0 links. Two buttons — "Send
   the offer" and "Not yet" — and ten enabled Hand on buttons on /work, none of
   which could name a recipient, a price or an expiry. Three of the thirteen
   acts cannot be performed without a value, and a confirmation that asks for
   none of them is a confirmation of nothing. The act declares what it needs;
   the panel will not confirm until it has it. */
type FieldSpec = { key: string; label: string; kind: "member" | "money" | "date" | "text"; hint?: string };
const NEEDS: Partial<Record<Act, FieldSpec[]>> = {
  on: [
    { key: "to", label: "Hand it to", kind: "member", hint: "They have to accept. Until they do, you still hold it." },
    { key: "by", label: "They have until", kind: "date", hint: "After this the offer lapses and nothing has changed." },
  ],
  reprice: [
    { key: "gbp", label: "New price", kind: "money", hint: "Both prices go on the row. Anybody watching sees that it changed." },
  ],
  extend: [
    { key: "by", label: "New deadline", kind: "date", hint: "Both records say you extended, and by how much." },
  ],
  dispute: [
    { key: "criterion", label: "Which criterion failed", kind: "text", hint: "The subject has to be a criterion, not a feeling." },
  ],
  evidence: [
    { key: "what", label: "What you are attaching", kind: "text", hint: "Both sides see it, and it cannot be withdrawn once the arbitrator has read it." },
  ],
};

/* ⛔ ROUND THREE R3-14 · WHAT THE ACT DOES TO THE JOB'S STATE, and for eight
   of the thirteen the answer is NOTHING — chasing somebody is not a state, and
   extending a deadline is not a state. Those eight write a row and leave the
   job where it was, which is the truth and is worth a reader learning. The
   five that do move it say so on the card, through `JobState`. */
const MOVES: Partial<Record<Act, BrickState>> = {
  back: "open",
  done: "delivered",
  withdraw: "returned",
  tick: "verified",
  dispute: "disputed",
};

/** ⛔ ROUND THREE R3-14 · the row an act writes, named. Every act confirmed
 *  with the same shaped sentence and nothing said where anything went. This is
 *  the same grammar the Wire's composer and the Wire's notifications use. */
const WRITES: Record<Act, (code: string) => string> = {
  back: (c) => `bricks[${c}].holder → null, bricks[${c}].state → open`,
  on: (c) => `requests[offer, subject=${c}]`,
  done: (c) => `bricks.approvals[${c}].holder`,
  nudge: (c) => `requests[nudge, subject=${c}]`,
  "chase-pay": (c) => `requests[release, subject=${c}]`,
  evidence: (c) => `disputes[${c}].evidence`,
  withdraw: (c) => `bricks[${c}].state → withdrawn, escrow[${c}].releasedAt`,
  reprice: (c) => `bricks[${c}].consideration, and the previous value beside it`,
  chase: (c) => `requests[chase, subject=${c}]`,
  extend: (c) => `bricks[${c}].deadline, and the previous date beside it`,
  tick: (c) => `bricks.approvals[${c}].issuer`,
  dispute: (c) => `disputes[${c}]`,
  repost: () => `bricks[a new code], carrying this one's criteria`,
};

function Acts({ code, acts, note, holder }: { code: string; acts: Act[]; note: string | null; holder?: string | null }) {
  const reduced = useReducedMotion();
  const [ask, setAsk] = React.useState<Act | null>(null);
  const [did, setDid] = React.useState<{ text: string; row: string } | null>(null);
  const [vals, setVals] = React.useState<Record<string, string>>({});
  const needs = ask ? NEEDS[ask] ?? [] : [];
  const ready = needs.every((f) => (vals[f.key] ?? "").trim());

  if (did) {
    return (
      <div style={{ display: "grid", gap: 7, paddingLeft: 6 }}>
        <span style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{
            display: "inline-flex", alignItems: "center", gap: 7, minHeight: 30, padding: "4px 12px",
            borderRadius: "var(--r-pill)", background: "var(--color-verified-room)", color: "var(--color-verified-deep)",
            fontSize: 11.5, fontWeight: 650,
          }}>{did.text}</span>
          <Link href={`/brick/${code}`} style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>See the row</Link>
        </span>
        <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{did.row}</span>
      </div>
    );
  }

  if (!acts.length && !note) return null;

  return (
    <div style={{ display: "grid", gap: 9, paddingLeft: 6 }}>
      {note && (
        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45, maxWidth: "58ch" }}>{note}</span>
      )}
      {/* ⛔ ROUND 14 · S3 · ONE BUTTON PER ROW, NOT THREE.
          A held job offered Hand back, Hand on and Declare done as three equal
          buttons, and `/work` shows twenty-seven of them: EIGHTY-ONE controls
          on one page, and the three-button row was the most repeated object on
          the tab.
          ⛔ NOTHING IS REMOVED AND NOTHING IS HIDDEN — hiding a consequential
          act behind a menu is worse than showing it. What changes is WEIGHT.
          The act this file marks `tone: "brand"` is the one a person actually
          takes; the rest are plain text, which is what they are: rare moves
          with a full confirmation behind them. Every one still opens the same
          panel, with the same question and the same note.
          ⚑ And this is a hierarchy fix before it is a density one. Three
          identical buttons say "these are equally likely", and on a held job
          they are not: one is what you do, two are what you do instead. */}
      {acts.length > 0 && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          {acts.map((a) => (
            ASK[a].tone === "brand" || acts.length === 1
              ? <Btn key={a} size="sm" tone={ASK[a].tone} onClick={() => setAsk(ask === a ? null : a)}>{ASK[a].label}</Btn>
              : <button key={a} type="button" className="act-quiet" data-on={ask === a ? "" : undefined}
                  onClick={() => setAsk(ask === a ? null : a)}>{ASK[a].label}</button>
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
              <span style={{ fontSize: 13, fontWeight: 700 }}>{ASK[ask].q}</span>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{ASK[ask].note}</span>
              {needs.map((f) => (
                <label key={f.key} style={{ display: "grid", gap: 4 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 650 }}>{f.label}</span>
                  {f.kind === "member" ? (
                    <select value={vals[f.key] ?? ""} onChange={(e) => setVals((v) => ({ ...v, [f.key]: e.target.value }))}
                      style={{ minHeight: 34, border: "1px solid var(--color-line)", background: "var(--color-surface)", padding: "0 10px", fontSize: 13, borderRadius: "var(--r-xs)" }}>
                      <option value="">Name somebody —</option>
                      {CANDIDATES.filter((h) => h !== holder).map((h) => (
                        <option key={h} value={h}>{MEMBER_BY_HANDLE[h]?.name ?? h}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={f.kind === "date" ? "date" : f.kind === "money" ? "number" : "text"}
                      value={vals[f.key] ?? ""} onChange={(e) => setVals((v) => ({ ...v, [f.key]: e.target.value }))}
                      placeholder={f.kind === "money" ? "£" : undefined}
                      style={{ minHeight: 34, border: "1px solid var(--color-line)", background: "var(--color-surface)", padding: "0 10px", fontSize: 13, borderRadius: "var(--r-xs)", width: "100%" }}
                    />
                  )}
                  {f.hint && <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{f.hint}</span>}
                </label>
              ))}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <Btn size="sm" tone={ASK[ask].tone ?? "solid"} disabled={!ready}
                  onClick={() => {
                    if (!ready) return;
                    const a = ask!;
                    const named = NEEDS[a]?.[0] ? ` · ${MEMBER_BY_HANDLE[vals[NEEDS[a]![0].key]]?.name.split(" ")[0] ?? vals[NEEDS[a]![0].key]}` : "";
                    setDid({ text: ASK[a].done + named, row: `wrote ${WRITES[a](code)}` });
                    setAsk(null); setVals({});
                    const moved = MOVES[a];
                    if (moved) window.dispatchEvent(new CustomEvent("pantara:job", { detail: { code, state: moved } }));
                  }}>
                  {ASK[ask].yes}
                </Btn>
                <Btn size="sm" onClick={() => { setAsk(null); setVals({}); }}>Not yet</Btn>
                {!ready && needs.length > 0 && (
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                    {needs.length === 1 ? "Fill the field above first." : "Fill both fields above first."}
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function WorkActs({
  code, state, transferable, issuer, at, holder,
}: { code: string; state: BrickState; transferable: boolean; issuer: string; at?: number; holder: string }) {
  /* `Hand on` is only an act where the job was marked transferable when it was
     issued. Elsewhere it is not disabled — it is absent, for the same reason
     every other illegal act is. */
  const acts = HELD_ACTS[state].filter((a) => a !== "on" || transferable);
  return <Acts code={code} acts={acts} note={standing(state, "held", issuer, at)} holder={holder} />;
}

export function IssuerActs({
  code, state, holder, at,
}: { code: string; state: BrickState; holder: string | null; at?: number }) {
  return <Acts code={code} acts={ISSUER_ACTS[state]} note={standing(state, "issued", holder, at)} holder={holder} />;
}
