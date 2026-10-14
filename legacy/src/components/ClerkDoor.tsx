"use client";
import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "./icons";

/* MOTION SOURCE · the disclosure collapse.
   An element mounts and unmounts under AnimatePresence, animating height and
   opacity in and out: Motion's exit-animation pattern, motion://examples/react/exit-animation (MotionScore S),
   with `initial`/`animate`/`exit` set as that example sets them. AT REST the
   closed state renders nothing and the open state renders its full height in
   the served markup; the animation is the transition between them and under
   `prefers-reduced-motion` it collapses to an instant swap. */

/* I1–I3 · THE CLERK, DECIDED AT THE DOOR.
   The Clerk can take notes inside a call and turn what was said into a summary,
   or into the basis of a contract. It is never on by default and it cannot be
   switched on once the call has started — a document assembled from half a
   conversation is a document about half a conversation.

   ⛔ ROUND 17 · §Q1 · "BOTH SIDES ANSWER BEFORE THE DOOR OPENS" IS RETRACTED BY
   THE FOUNDER, 20 SEPTEMBER. His words: *"you do not need to ask permission."*
   ONE PERSON'S ACCESS IS ENOUGH. This component used to compute `both = on &&
   theyAgreed` and print "It stays off unless both of you say yes" — a
   mutual-consent rule the desk wrote and he has removed.

   ⛔ AND WHAT REPLACES IT IS NOT NOTHING, WHICH IS THE WHOLE POINT. NOTICE IS
   NOT PERMISSION: the other side is TOLD — before the call in this door, and
   persistently inside the room — and can leave. Nobody waits on anybody. It is
   also the version that stays defensible in the UK and EU, which this product
   models: one-party notice, never one-party secrecy.

   The price is two parts and both are shown before you commit to either: a fixed
   amount when the call opens, and a per-minute amount after. ⛔ §X2 · it comes
   out of the SAME pool the Analyst spends, not a separate one — the rail's
   balance is the balance.

   §Y1 · four choices, not three. The fourth is CUSTOM: you write the task and
   the Clerk carries it out for the whole call. It is the one option that cannot
   be a pill with a tooltip, because the instruction IS the configuration — so
   choosing it opens a field, and the estimate below updates to say a custom
   watch costs the same as both. */

type Produce = "summary" | "contract-basis" | "both" | "custom";

export function ClerkDoor({
  callId, minutes, perCall, perMinute, them, startedBy, initial, paid,
}: {
  callId: string; minutes: number; perCall: number; perMinute: number;
  them: string;
  /** ⛔ §Q1 · WHO TURNED IT ON, never who agreed to it. `null` means nobody has. */
  startedBy: string | null; initial?: boolean;
  /* ⛔ ROUND ELEVEN · B4 · THE PAID CLERK WAS FREE IF YOU FOUND IT. `/clerk` is
   *  behind Operator and this control — the same feature, one click from the
   *  Workroom's first screen — **had no tier check of any kind**. A free
   *  account switched it on and read the price. */
  paid: boolean;
}) {
  const reduced = useReducedMotion();
  const [on, setOn] = React.useState(!!initial);
  const [produce, setProduce] = React.useState<Produce>("summary");
  const [task, setTask] = React.useState("");
  const customReady = produce !== "custom" || task.trim().length > 3;
  /* §Q1 · one switch, one person. `both` is gone. */
  const lit = on;
  const estimate = perCall + minutes * perMinute;

  const OPTIONS: { id: Produce; t: string; d: string }[] = [
    { id: "summary", t: "A summary", d: "What was decided and what each side promised." },
    { id: "contract-basis", t: "A basis for a contract", d: "The terms as spoken, laid out for the Clerk to draft from." },
    { id: "both", t: "Both", d: "The summary, and the terms pulled out of it." },
    { id: "custom", t: "Something else", d: "You write the task and it carries that out for the whole call, alongside nothing else." },
  ];

  return (
    <div style={{
      borderRadius: "var(--r-card)", overflow: "hidden",
      background: lit ? "var(--color-clerk-room, var(--color-surface))" : "var(--color-surface)",
      outline: lit ? "2px solid var(--color-d-le)" : "none", outlineOffset: -2,
      transition: "outline-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
    }}>
      <div style={{ padding: "15px 17px", display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 11, minWidth: 0 }}>
          <span style={{
            width: 32, height: 32, borderRadius: 10, display: "grid", placeItems: "center",
            background: lit ? "var(--color-d-le)" : "var(--color-sunk)",
            color: lit ? "#fff" : "var(--color-ink-3)",
            transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
          }}><Icon name="clerk" size={17} /></span>
          <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
            {/* ⛔ ROUND 10 · §AO2's LAST LINE · TWO THINGS WERE CALLED "THE
                CLERK" AND ONE ROOM NOW HAS BOTH. This is the CONTRACT — a
                document, decided before the call, gated on Operator. The
                note-taker inside the room is the SCRIBE. A member who thinks
                the note-taker is the contract will believe a call has committed
                them to something, which is the worst confusion this product
                could hand somebody. */}
            <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: "-0.02em" }}>A Clerk contract on this call</span>
            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
              The document, not the note-taker. Decided before you join, and it cannot be started once the call has.
            </span>
          </span>
        </span>

        {/* ⛔ REFUSED, NOT HIDDEN — which is this product's own rule and the
            one `HouseGate` was rebuilt around in 9V: *nothing about what it
            does is a secret, and you can read all of it before you decide.*
            The four choices and both halves of the price stay on screen; the
            switch is the thing Operator buys. ⚑ And it goes to `/clerk`, which
            since B3 is where the Clerk's own name goes from every menu — the
            gate there says what is behind it and carries the route to the
            till. Sending this button straight to `/premium` would re-open the
            fault B3 just closed. */}
        {!paid ? (
          <Link href="/clerk" className="btn" style={{ flex: "0 0 auto", whiteSpace: "nowrap" }}>
            Operator opens this
          </Link>
        ) : (
        <button type="button" role="switch" aria-checked={on} onClick={() => setOn((v) => !v)}
          style={{
            width: 56, height: 34, borderRadius: "var(--r-xs)", padding: 4, flex: "0 0 auto",
            background: on ? "var(--color-d-le)" : "var(--color-sunk)",
            display: "flex", justifyContent: on ? "flex-end" : "flex-start",
            transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
          }}>
          <motion.span layout transition={{ type: "spring", stiffness: 520, damping: 34 }}
            style={{ width: 26, height: 26, borderRadius: "var(--r-xs)", background: "var(--color-paper)", display: "block" }} />
        </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {on && paid && (
          <motion.div
            initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.26, 0.02, 0.23, 0.94] }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ padding: "0 17px 16px", display: "grid", gap: 13, borderTop: "1px solid var(--color-line-2)", paddingTop: 14 }}>
              <div style={{ display: "grid", gap: 7 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".13em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                  What it should produce
                </span>
                <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                  {OPTIONS.map((o) => (
                    <button key={o.id} type="button" onClick={() => setProduce(o.id)} title={o.d}
                      style={{
                        height: 32, padding: "0 13px", borderRadius: 10, fontSize: 13, fontWeight: 650,
                        background: produce === o.id ? "var(--color-ink)" : "var(--color-sunk)",
                        color: produce === o.id ? "var(--color-paper)" : "var(--color-ink-2)",
                        transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
                      }}>{o.t}</button>
                  ))}
                </div>
                <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                  {OPTIONS.find((o) => o.id === produce)!.d}
                </span>

                {/* §Y1 · the fourth choice is the instruction itself */}
                <AnimatePresence initial={false}>
                  {produce === "custom" && (
                    <motion.div
                      initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.26, ease: [0.26, 0.02, 0.23, 0.94] }}
                      style={{ overflow: "hidden" }}
                    >
                      <div style={{ display: "grid", gap: 7, paddingTop: 4 }}>
                        <textarea
                          value={task} onChange={(e) => setTask(e.target.value)}
                          rows={2} aria-label="What the Clerk should do throughout this call"
                          placeholder="Watch for anything that changes the price or the date, and say so at the end."
                          style={{
                            width: "100%", resize: "vertical", minHeight: 62, padding: "11px 13px",
                            borderRadius: "var(--r-xs)", background: "var(--color-sunk)",
                            fontSize: 13, lineHeight: 1.45, color: "var(--color-ink)",
                            outline: task.trim() ? "1.5px solid var(--color-d-le)" : "1.5px solid var(--color-line)",
                            outlineOffset: -1, transition: "outline-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
                          }}
                        />
                        <span style={{ fontSize: 11.5, color: customReady ? "var(--color-verified)" : "var(--color-ink-3)", lineHeight: 1.4 }}>
                          {customReady
                            ? `${them} sees this instruction before the call opens, word for word.`
                            : "Write the task. Both of you see it before the call opens, and it cannot change once it has."}
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* I3 · both halves of the price, before you commit to either */}
              <div style={{ display: "grid", gap: 8, padding: 13, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13 }}>
                  <span style={{ color: "var(--color-ink-2)" }}>When the call opens</span>
                  <span className="fig" style={{ fontWeight: 700 }}>{perCall} credits</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13 }}>
                  <span style={{ color: "var(--color-ink-2)" }}>Every minute after</span>
                  <span className="fig" style={{ fontWeight: 700 }}>{perMinute} credit</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, paddingTop: 7, borderTop: "1px solid var(--color-line-2)" }}>
                  <span style={{ fontWeight: 700 }}>This call, at {minutes} minutes</span>
                  <span className="fig" style={{ fontWeight: 800 }}>{estimate} credits</span>
                </div>
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                  Out of the one pool the Analyst also spends — the balance in the corner is the balance.
                </span>
              </div>

              <div style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap" }}>
                {/* ⛔ §Q2 · THE CHIP USED TO SAY "Waiting on Meera". Nobody is
                    waited on. It says what will HAPPEN to them instead — told,
                    in the room, for as long as it runs — which is a statement
                    about the call rather than a request for an answer.
                    ⚑ solid fills, deep writes: 2.30:1 was measured on the old
                    amber half of this ternary. */}
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: 8, height: 30, padding: "0 12px",
                  borderRadius: "var(--r-xs)", fontSize: 11.5, fontWeight: 650,
                  background: customReady ? "var(--color-verified-room)" : "var(--color-delivered-room)",
                  color: customReady ? "var(--color-verified-deep)" : "var(--color-delivered-deep)",
                }}>
                  {!customReady ? "Waiting on your instruction" : `${them} will be told`}
                </span>
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                  {!customReady ? "A custom watch needs a task before it can run."
                    : startedBy && startedBy !== them
                      ? "On when the call opens. They see it the whole time, and they can leave."
                      : "On when the call opens. Nobody is asked; they are told, and they can leave."}
                </span>
                <Link href="/clerk" style={{ marginLeft: "auto", fontSize: 11.5, color: "var(--color-ink-3)" }}>What it writes</Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
