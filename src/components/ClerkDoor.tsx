"use client";
import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "./icons";

/* I1–I3 · THE CLERK, DECIDED AT THE DOOR.
   The Clerk can take notes inside a call and turn what was said into a summary,
   or into the basis of a contract. It is never on by default and it cannot be
   switched on once the call has started — a person who joined without agreeing
   to notes has not agreed to notes. Both sides answer before the door opens.

   The price is two parts and both are shown before you commit to either: a fixed
   amount when the call opens, and a per-minute amount after. It is counted on
   the Clerk's own meter and never taken from the Analyst's. */

export function ClerkDoor({
  callId, minutes, perCall, perMinute, them, theyAgreed, initial,
}: {
  callId: string; minutes: number; perCall: number; perMinute: number;
  them: string; theyAgreed: boolean; initial?: boolean;
}) {
  const reduced = useReducedMotion();
  const [on, setOn] = React.useState(!!initial);
  const [produce, setProduce] = React.useState<"summary" | "contract-basis" | "both">("summary");
  const both = on && theyAgreed;
  const estimate = perCall + minutes * perMinute;

  const OPTIONS: { id: typeof produce; t: string; d: string }[] = [
    { id: "summary", t: "A summary", d: "What was decided and what each side promised." },
    { id: "contract-basis", t: "A basis for a contract", d: "The terms as spoken, laid out for the Clerk to draft from." },
    { id: "both", t: "Both", d: "The summary, and the terms pulled out of it." },
  ];

  return (
    <div style={{
      borderRadius: "var(--r-card)", overflow: "hidden",
      background: both ? "var(--color-clerk-room, var(--color-surface))" : "var(--color-surface)",
      outline: both ? "2px solid var(--color-d-le)" : "none", outlineOffset: -2,
      transition: "outline-color 260ms var(--ease-out)",
    }}>
      <div style={{ padding: "15px 17px", display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 11, minWidth: 0 }}>
          <span style={{
            width: 32, height: 32, borderRadius: 10, display: "grid", placeItems: "center",
            background: both ? "var(--color-d-le)" : "var(--color-sunk)",
            color: both ? "#fff" : "var(--color-ink-3)",
            transition: "background-color 260ms var(--ease-out), color 260ms var(--ease-out)",
          }}><Icon name="clerk" size={17} /></span>
          <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
            <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: "-0.02em" }}>The Clerk on this call</span>
            <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>
              Decided before you join. It cannot be started once the call has.
            </span>
          </span>
        </span>

        <button type="button" role="switch" aria-checked={on} onClick={() => setOn((v) => !v)}
          style={{
            width: 56, height: 34, borderRadius: 11, padding: 4, flex: "0 0 auto",
            background: on ? "var(--color-d-le)" : "var(--color-sunk)",
            display: "flex", justifyContent: on ? "flex-end" : "flex-start",
            transition: "background-color 220ms var(--ease-out)",
          }}>
          <motion.span layout transition={{ type: "spring", stiffness: 520, damping: 34 }}
            style={{ width: 26, height: 26, borderRadius: 8, background: "var(--color-paper)", display: "block" }} />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {on && (
          <motion.div
            initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.26, 0.02, 0.23, 0.94] }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ padding: "0 17px 16px", display: "grid", gap: 13, borderTop: "1px solid var(--color-line-2)", paddingTop: 14 }}>
              <div style={{ display: "grid", gap: 7 }}>
                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".13em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                  What it should produce
                </span>
                <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                  {OPTIONS.map((o) => (
                    <button key={o.id} type="button" onClick={() => setProduce(o.id)} title={o.d}
                      style={{
                        height: 32, padding: "0 13px", borderRadius: 10, fontSize: 12.5, fontWeight: 650,
                        background: produce === o.id ? "var(--color-ink)" : "var(--color-sunk)",
                        color: produce === o.id ? "var(--color-paper)" : "var(--color-ink-2)",
                        transition: "background-color 180ms var(--ease-out), color 180ms var(--ease-out)",
                      }}>{o.t}</button>
                  ))}
                </div>
                <span style={{ fontSize: 12, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                  {OPTIONS.find((o) => o.id === produce)!.d}
                </span>
              </div>

              {/* I3 · both halves of the price, before you commit to either */}
              <div style={{ display: "grid", gap: 8, padding: 13, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 12.5 }}>
                  <span style={{ color: "var(--color-ink-2)" }}>When the call opens</span>
                  <span className="fig" style={{ fontWeight: 700 }}>{perCall} units</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 12.5 }}>
                  <span style={{ color: "var(--color-ink-2)" }}>Every minute after</span>
                  <span className="fig" style={{ fontWeight: 700 }}>{perMinute} unit</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, paddingTop: 7, borderTop: "1px solid var(--color-line-2)" }}>
                  <span style={{ fontWeight: 700 }}>This call, at {minutes} minutes</span>
                  <span className="fig" style={{ fontWeight: 800 }}>{estimate} units</span>
                </div>
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                  On the Clerk's meter. Never taken from the Analyst's allowance.
                </span>
              </div>

              <div style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: 8, height: 30, padding: "0 12px",
                  borderRadius: 9, fontSize: 12, fontWeight: 650,
                  background: theyAgreed ? "var(--color-verified-room)" : "var(--color-delivered-room)",
                  color: theyAgreed ? "var(--color-verified)" : "var(--color-delivered)",
                }}>
                  {theyAgreed ? `${them} agreed too` : `Waiting on ${them}`}
                </span>
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                  {theyAgreed ? "It will be on when the call opens." : "It stays off unless both of you say yes."}
                </span>
                <Link href="/clerk" style={{ marginLeft: "auto", fontSize: 12, color: "var(--color-ink-3)" }}>What it writes</Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
