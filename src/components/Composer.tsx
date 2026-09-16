"use client";
import * as React from "react";
import { Avatar } from "./Picture";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Micro, Fig, Money, Panel, Btn, Chip, MemberName, Seal } from "./prim";
import { FOLD_WORDS } from "@/lib/wire";

/* MOTION SOURCE · the disclosure collapse.
   An element mounts and unmounts under AnimatePresence, animating height and
   opacity in and out: Motion's exit-animation pattern, motion://examples/react/exit-animation (MotionScore S),
   with `initial`/`animate`/`exit` set as that example sets them. AT REST the
   closed state renders nothing and the open state renders its full height in
   the served markup; the animation is the transition between them and under
   `prefers-reduced-motion` it collapses to an instant swap. */

/* Wire objective 2: the composer is an act picker. Six acts are declared, and
   four of them are bound to an object — they are unreachable until you name the
   object they act on, and they are reachable wherever that object appears. */

const ACTS = [
  { id: "say", label: "Say", bound: null, hint: "A statement. Nothing is attached." },
  { id: "ask", label: "Ask", bound: null, hint: "Demand, stated before a brick exists. The Market reads this." },
  { id: "cut", label: "Cut a brick", bound: "thread", hint: "Terminates a conversation in a piece of work, written in one transaction with the message that produced it." },
  { id: "quote", label: "Quote a brick", bound: "brick", hint: "A priced statement about work the reader can see. Stores the code, never a copy." },
  { id: "offer", label: "Offer to fill", bound: "brick", hint: "Against an open brick. The issuer gets one terminal decision." },
  { id: "verify", label: "Tick a delivery", bound: "brick", hint: "Against a job you issued and somebody has delivered. Your tick is half of what closes it." },
] as const;

type ActId = (typeof ACTS)[number]["id"];

export function Composer({ me, openBricks }: { me: string; openBricks: { code: string; title: string }[] }) {
  const [act, setAct] = React.useState<ActId>("say");
  const [body, setBody] = React.useState("");
  const [object, setObject] = React.useState<string | null>(null);
  const [audience, setAudience] = React.useState("everyone");
  const [deferred, setDeferred] = React.useState("");
  const reduced = useReducedMotion();
  /* The feed is the subject, so the composer is one line until you reach for it.
     Threads does the same with a floating button; a line reads better here
     because it also says what you are about to write. */
  const [open, setOpen] = React.useState(false);

  const current = ACTS.find((a) => a.id === act)!;
  const needsObject = current.bound !== null;
  const firstPara = body.split("\n\n")[0] ?? "";
  const words = firstPara.trim() ? firstPara.trim().split(/\s+/).length : 0;
  const overFold = words > FOLD_WORDS;

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 12,
          padding: "14px 18px", borderBottom: "1px solid var(--color-line)",
          background: "var(--color-surface)", textAlign: "left",
        }}>
        <Avatar handle={me} size={34} />
        <span style={{ flex: 1, fontSize: 14.5, color: "var(--color-ink-3)" }}>Say something, ask for something, or offer to fill a job</span>
        <span style={{
          height: 34, padding: "0 16px", borderRadius: "var(--r-xs)", background: "var(--color-brand)", color: "#fff",
          fontSize: 13, fontWeight: 700, display: "grid", placeItems: "center", flex: "0 0 auto",
        }}>Say something</span>
      </button>
    );
  }

  return (
    <div style={{ borderBottom: "1px solid var(--color-line)", background: "var(--color-surface)" }}>
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid var(--color-line-2)", overflowX: "auto" }}>
        {ACTS.map((a) => (
          <button type="button" key={a.id} onClick={() => { setAct(a.id); if (!a.bound) setObject(null); }}
            title={a.hint}
            style={{
              padding: "8px 12px", fontSize: 12, whiteSpace: "nowrap",
              fontWeight: act === a.id ? 560 : 450,
              color: act === a.id ? "var(--color-ink)" : "var(--color-ink-3)",
              borderBottom: act === a.id ? "2px solid var(--color-ink)" : "2px solid transparent",
              transition: "color var(--d-fast) var(--ease-out)",
            }}>
            {a.label}
            {a.bound && <span className="micro" style={{ marginLeft: 6, color: "var(--color-ink-3)" }}>· {a.bound}</span>}
          </button>
        ))}
      </div>

      <div style={{ padding: "12px 14px", display: "grid", gridTemplateColumns: "28px minmax(0,1fr)", gap: 10 }}>
        <Avatar handle={me} size={28} />
        <div style={{ display: "grid", gap: 9, minWidth: 0 }}>
          <Micro style={{ color: "var(--color-ink-3)" }}>{current.hint}</Micro>

          {needsObject && (
            <div style={{ display: "grid", gap: 5 }}>
              <select value={object ?? ""} onChange={(e) => setObject(e.target.value || null)}
                style={{ minHeight: 32, border: 0, background: "var(--color-sunk)", padding: "0 12px", fontSize: 12.5, borderRadius: "var(--r-pill)" }}>
                <option value="">Name the {current.bound} this acts on —</option>
                {openBricks.map((b) => <option key={b.code} value={b.code}>{b.code} · {b.title}</option>)}
              </select>
            </div>
          )}

          <textarea
            value={body} onChange={(e) => setBody(e.target.value)}
            placeholder={act === "ask" ? "What do you want, and what will you pay for it?" : "Say it."}
            rows={3}
            style={{ resize: "vertical", fontSize: 13.5, lineHeight: 1.55, border: "1px solid var(--color-line)", padding: "8px 10px", background: "var(--color-surface)", minHeight: 60 }}
          />

          <AnimatePresence initial={false}>
            {overFold && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                transition={{ duration: reduced ? 0 : 0.2, ease: [0, 0, 0.2, 1] }} style={{ overflow: "hidden" }}
              >
                <div style={{ borderLeft: "2px solid var(--color-ink)", background: "var(--color-sunk)", padding: "8px 10px", display: "grid", gap: 4 }}>
                  <Micro style={{ color: "var(--color-ink)" }}>
                    {words} words in the opening paragraph — the ceiling above the fold is {FOLD_WORDS}
                  </Micro>
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                    The tail moves to the deferred channel.
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <textarea
            value={deferred} onChange={(e) => setDeferred(e.target.value)}
            placeholder="The deferred half — the detail, the caveat, the sample size. Optional."
            rows={2}
            style={{ resize: "vertical", fontSize: 12.5, lineHeight: 1.55, border: "1px dashed var(--color-line)", padding: "7px 10px", background: "var(--color-paper)", color: "var(--color-ink-2)" }}
          />

          <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <Micro>Audience</Micro>
              <select value={audience} onChange={(e) => setAudience(e.target.value)}
                style={{ minHeight: 32, border: "1px solid var(--color-line)", background: "transparent", padding: "0 6px", fontSize: 11.5, borderRadius: 0 }}>
                <option value="everyone">Everybody</option>
                <option value="assurance">The Assurance Room</option>
                <option value="the-bench">The Bench</option>
                <option value="reorg">Reorg</option>
              </select>
            </div>
            <Btn tone="solid" size="sm" disabled={!body.trim() || (needsObject && !object)}>
              {needsObject && !object ? `Name a ${current.bound} first` : current.label}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
