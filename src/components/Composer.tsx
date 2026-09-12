"use client";
import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Micro, Fig, Money, Panel, Btn, Chip, MemberName, Seal } from "./prim";
import { IdentitySquare } from "./IdentitySquare";
import { FOLD_WORDS } from "@/lib/wire";

/* Wire objective 2: the composer is an act picker. Six acts are declared, and
   four of them are bound to an object — they are unreachable until you name the
   object they act on, and they are reachable wherever that object appears. */

const ACTS = [
  { id: "say", label: "Say", bound: null, hint: "A statement. Nothing is attached." },
  { id: "ask", label: "Ask", bound: null, hint: "Demand, stated before a brick exists. The Market reads this." },
  { id: "cut", label: "Cut a brick", bound: "thread", hint: "Terminates a conversation in a piece of work, written in one transaction with the message that produced it." },
  { id: "quote", label: "Quote a brick", bound: "brick", hint: "A priced statement about work the reader can see. Stores the code, never a copy." },
  { id: "offer", label: "Offer to fill", bound: "brick", hint: "Against an open brick. The issuer gets one terminal decision." },
  { id: "verify", label: "Verify", bound: "brick", hint: "Against a delivered brick you do not hold. Commits your own standing." },
] as const;

type ActId = (typeof ACTS)[number]["id"];

export function Composer({ me, openBricks }: { me: string; openBricks: { code: string; title: string }[] }) {
  const [act, setAct] = React.useState<ActId>("say");
  const [body, setBody] = React.useState("");
  const [object, setObject] = React.useState<string | null>(null);
  const [audience, setAudience] = React.useState("everyone");
  const [deferred, setDeferred] = React.useState("");
  const reduced = useReducedMotion();

  const current = ACTS.find((a) => a.id === act)!;
  const needsObject = current.bound !== null;
  const firstPara = body.split("\n\n")[0] ?? "";
  const words = firstPara.trim() ? firstPara.trim().split(/\s+/).length : 0;
  const overFold = words > FOLD_WORDS;

  return (
    <div style={{ borderBottom: "1px solid var(--color-rule)", background: "var(--color-panel)" }}>
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid var(--color-rule-2)", overflowX: "auto" }}>
        {ACTS.map((a) => (
          <button key={a.id} onClick={() => { setAct(a.id); if (!a.bound) setObject(null); }}
            title={a.hint}
            style={{
              padding: "8px 12px", fontSize: 12, whiteSpace: "nowrap",
              fontWeight: act === a.id ? 560 : 450,
              color: act === a.id ? "var(--color-ink)" : "var(--color-ink-3)",
              borderBottom: act === a.id ? "2px solid var(--color-ink)" : "2px solid transparent",
              transition: "color var(--d-fast) var(--ease-out)",
            }}>
            {a.label}
            {a.bound && <span className="micro" style={{ marginLeft: 6, color: "var(--color-ink-4)" }}>· {a.bound}</span>}
          </button>
        ))}
      </div>

      <div style={{ padding: "12px 14px", display: "grid", gridTemplateColumns: "28px minmax(0,1fr)", gap: 10 }}>
        <IdentitySquare handle={me} size={28} />
        <div style={{ display: "grid", gap: 9, minWidth: 0 }}>
          <Micro style={{ color: "var(--color-ink-3)" }}>{current.hint}</Micro>

          {needsObject && (
            <div style={{ display: "grid", gap: 5 }}>
              <select value={object ?? ""} onChange={(e) => setObject(e.target.value || null)}
                style={{ height: 28, border: "1px solid var(--color-rule)", background: "var(--color-recess)", padding: "0 8px", fontSize: 12, borderRadius: 0 }}>
                <option value="">Name the {current.bound} this acts on —</option>
                {openBricks.map((b) => <option key={b.code} value={b.code}>{b.code} · {b.title}</option>)}
              </select>
            </div>
          )}

          <textarea
            value={body} onChange={(e) => setBody(e.target.value)}
            placeholder={act === "ask" ? "What do you want, and what will you pay for it?" : "Say it."}
            rows={3}
            style={{ resize: "vertical", fontSize: 13.5, lineHeight: 1.55, border: "1px solid var(--color-rule)", padding: "8px 10px", background: "var(--color-panel)", minHeight: 60 }}
          />

          <AnimatePresence initial={false}>
            {overFold && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                transition={{ duration: reduced ? 0 : 0.2, ease: [0, 0, 0.2, 1] }} style={{ overflow: "hidden" }}
              >
                <div style={{ borderLeft: "2px solid var(--color-ink)", background: "var(--color-recess)", padding: "8px 10px", display: "grid", gap: 4 }}>
                  <Micro style={{ color: "var(--color-ink)" }}>
                    {words} words in the opening paragraph — the ceiling above the fold is {FOLD_WORDS}
                  </Micro>
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                    The tail moves to the deferred channel. It is not truncated: a post has three registers — at rest,
                    on demand, and refused — and it must be whole without its deferred half.
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <textarea
            value={deferred} onChange={(e) => setDeferred(e.target.value)}
            placeholder="The deferred half — the detail, the caveat, the sample size. Optional."
            rows={2}
            style={{ resize: "vertical", fontSize: 12.5, lineHeight: 1.55, border: "1px dashed var(--color-rule)", padding: "7px 10px", background: "var(--color-canvas)", color: "var(--color-ink-2)" }}
          />

          <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <Micro>Audience</Micro>
              <select value={audience} onChange={(e) => setAudience(e.target.value)}
                style={{ height: 24, border: "1px solid var(--color-rule)", background: "transparent", padding: "0 6px", fontSize: 11.5, borderRadius: 0 }}>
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
