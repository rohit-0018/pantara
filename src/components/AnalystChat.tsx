"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Label, Btn, Chip, Panel, Money, Fig, DomainMark, Seal, MemberName } from "./prim";
import { SpringNum, Columns, StackBar } from "./draw";
import { Mark } from "./Shell";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import type { AnalystTurn, DraftBrick } from "@/lib/types";
import { gbp } from "@/lib/fmt";

/* MOTION SOURCE · the Analyst answering.
   Two mechanisms. The turn fades in under AnimatePresence — Motion's
   exit-animation pattern, motion://examples/react/exit-animation (MotionScore S).
   The thinking indicator is a CSS `steps()` keyframe on the `content` of a
   pseudo-element, which is a stylesheet mechanism rather than a Motion one and
   is named here because nothing else in the file explains it.
   SOURCE: hand-rolled CSS steps() ellipsis. It holds at "…" under
   `prefers-reduced-motion`, so the state is legible without the loop. */

/* Pantara Analyst. Everything it says is attributed to the rows behind it, and
   nothing it drafts reaches the Market until the member authorises it. */

const SUGGESTIONS = [
  "Break this objective into priced jobs",
  "Who has actually delivered audit work?",
  "What does a token opinion cost and how long does it take?",
  "What is my network missing?",
];

export function AnalystChat({ turns, drafts, asked }: { turns: AnalystTurn[]; drafts: DraftBrick[]; asked?: string }) {
  const hue = SURFACE_HUE.analyst;
  const [input, setInput] = React.useState("");
  /* A question asked from the box above arrives here already sent. */
  const [sent, setSent] = React.useState<string[]>(asked ? [asked] : []);
  const [authorised, setAuthorised] = React.useState<number[]>([]);
  const reduced = useReducedMotion();
  const all = [...turns, ...sent.map((body, i) => ({ id: `s${i}`, at: 0, role: "member" as const, body }))];

  return (
    <div style={{ display: "grid", gap: 18, paddingBottom: 8 }}>
      {all.map((t, i) => (
        <div key={t.id} className="arrive" style={{ ["--delay" as string]: `${Math.min(i * 40, 180)}ms` }}>
          {t.role === "member" ? (
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <div style={{ maxWidth: "70%", padding: "14px 18px", borderRadius: "var(--r-card) var(--r-card) var(--r-xs) var(--r-card)", background: "var(--color-ink)", color: "var(--color-paper)", fontSize: 15, lineHeight: 1.5 }}>
                {t.body}
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "36px minmax(0,1fr)", gap: 12 }}>
              <span style={{ width: 36, height: 36, borderRadius: "var(--r-xs)", background: hue.solid, display: "grid", placeItems: "center", marginTop: 2 }}>
                <Mark size={20} />
              </span>
              <div style={{ display: "grid", gap: 12, minWidth: 0 }}>
                <div style={{ padding: "16px 20px", borderRadius: "var(--r-xs) var(--r-card) var(--r-card) var(--r-card)", background: hue.room, color: hue.deep, fontSize: 15, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                  {"generated" in t && t.generated && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 7, marginBottom: 10, padding: "4px 11px", borderRadius: "var(--r-pill)", background: "rgba(255,255,255,.65)", fontSize: 12, fontWeight: 650 }}>
                      Written by the Analyst — not a claim from the record
                    </span>
                  )}
                  {t.body}
                </div>

                {"refusal" in t && t.refusal && (
                  <div style={{ padding: "13px 16px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)", display: "grid", gap: 5 }}>
                    <Label>What it will not do</Label>
                    <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>{t.refusal}</span>
                  </div>
                )}

                {"drafts" in t && t.drafts && <Drafts drafts={t.drafts} authorised={authorised} setAuthorised={setAuthorised} />}

                {"provenance" in t && t.provenance && (
                  <div style={{ display: "grid", gap: 8 }}>
                    <Label>Where that came from</Label>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {t.provenance.map((p, k) => (
                        <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "7px 12px", borderRadius: "var(--r-pill)", background: "var(--color-surface)", fontSize: 12 }}>
                          <span style={{ fontWeight: 650 }}>{p.label}</span>
                          <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)" }}>{p.table}</span>
                          {p.ids.slice(0, 3).map((id) => (
                            <Link key={id} href={id.match(/^[A-Z]{2}-/) ? `/brick/${id}` : "#"}>
                              <span className="fig" style={{ fontSize: 11, padding: "2px 7px", borderRadius: "var(--r-pill)", background: hue.room, color: hue.deep }}>{id}</span>
                            </Link>
                          ))}
                          {p.ids.length > 3 && <span style={{ fontSize: 11, color: "var(--color-ink-3)" }}>+{p.ids.length - 3}</span>}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {"metering" in t && t.metering ? (
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                    {t.metering} credits · written as a metering row against you, out of the one pool
                  </span>
                ) : null}
              </div>
            </div>
          )}
        </div>
      ))}

      <AnimatePresence>
        {sent.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ display: "grid", gridTemplateColumns: "36px minmax(0,1fr)", gap: 12 }}>
            <span style={{ width: 36, height: 36, borderRadius: "var(--r-xs)", background: hue.solid, display: "grid", placeItems: "center" }}><Mark size={20} /></span>
            <div style={{ padding: "16px 20px", borderRadius: "var(--r-xs) var(--r-card) var(--r-card) var(--r-card)", background: hue.room, color: hue.deep, fontSize: 15 }}>
              <span className="thinking">Reading the record</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div style={{
        position: "sticky", bottom: 0, display: "grid", gap: 10, zIndex: 5,
        background: "linear-gradient(to bottom, transparent, var(--color-paper) 22%)",
        paddingTop: 26, paddingBottom: 16, marginTop: 6,
      }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {SUGGESTIONS.map((s) => <Chip key={s} wrap onClick={() => setInput(s)}>{s}</Chip>)}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (input.trim()) { setSent((x) => [...x, input.trim()]); setInput(""); } }}
          style={{ display: "flex", gap: 10, alignItems: "center", padding: 8, borderRadius: "var(--r-pill)", background: "var(--color-surface)" }}>
          <input value={input} onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything, or state an objective"
            style={{ flex: 1, fontSize: 15, padding: "0 14px", minHeight: 40 }} />
          <Btn type="submit" tone="brand" disabled={!input.trim()}>Ask</Btn>
        </form>
      </div>
      <style>{`
        .thinking { opacity: .7; }
        .thinking::after { content: "…"; animation: dots 1.4s steps(4,end) infinite; }
        @media (prefers-reduced-motion: reduce) { .thinking::after { animation: none; content: "…" } }
      `}</style>
    </div>
  );
}

/* §AD3/§AG2 · DECOMPOSITION PRODUCES A BLOCK, NOT A PILE.
   It used to hand back nine numbered rows with "after 1, 3" written in grey on
   the end of each — which is an ordering nobody can see and nothing can act on.
   The same nine jobs are one BLOCK now: it has a depth, a width, and the
   authorise control posts it as a single piece of work with the order kept. */
function Drafts({ drafts, authorised, setAuthorised }: { drafts: DraftBrick[]; authorised: number[]; setAuthorised: (f: number[]) => void }) {
  const total = drafts.reduce((t, d) => t + d.openingPrice, 0);
  const on = (n: number) => authorised.includes(n);
  /* the chain, from the drafted dependencies */
  const rank = (seq: number, seen = new Set<number>()): number => {
    const d = drafts.find((x) => x.seq === seq);
    if (!d || !d.dependsOn.length || seen.has(seq)) return 0;
    seen.add(seq);
    return 1 + Math.max(...d.dependsOn.map((x) => rank(x, seen)));
  };
  const depth = drafts.length ? Math.max(...drafts.map((d) => rank(d.seq))) + 1 : 0;
  const free = drafts.filter((d) => d.dependsOn.length === 0).length;
  return (
    <div style={{ display: "grid", gap: 14, padding: 20, borderRadius: "var(--r-card)", background: "var(--color-surface)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", alignItems: "baseline" }}>
        <div style={{ display: "grid", gap: 4 }}>
          <Label>One block · {drafts.length} bricks</Label>
          <span style={{ fontSize: 12.5, color: "var(--color-ink-2)" }}>
            <span className="fig" style={{ fontWeight: 650, color: "var(--color-ink)" }}>{depth}</span> deep, so nothing closes it faster than {depth} jobs in sequence.{" "}
            <span className="fig" style={{ fontWeight: 650, color: "var(--color-ink)" }}>{free}</span> can start on day one.
          </span>
        </div>
        <span style={{ display: "inline-flex", gap: 8, alignItems: "baseline" }}>
          <SpringNum value={total} prefix="£" compact size={26} weight={800} display />
          <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>at opening prices</span>
        </span>
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        {drafts.map((d) => (
          <div key={d.seq} style={{
            display: "grid", gridTemplateColumns: "26px auto minmax(0,1fr) auto auto", gap: 12, alignItems: "center",
            padding: "12px 14px", borderRadius: "var(--r-sm)",
            background: on(d.seq) ? DOMAIN_HUE[d.domain].room : "var(--color-sunk)",
          }}>
            <span className="fig" style={{ fontSize: 12, fontWeight: 700, color: "var(--color-ink-3)" }}>{d.seq}</span>
            <DomainMark id={d.domain} size={26} />
            <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
              <span style={{ fontSize: 13.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.title}</span>
              <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span className="fig" style={{ fontSize: 10.5, color: "var(--color-ink-3)" }}>{d.typeCode}</span>
                {d.dependsOn.length > 0 && <span style={{ fontSize: 10.5, color: "var(--color-ink-3)" }}>after {d.dependsOn.join(", ")}</span>}
                {d.gap && <span style={{ fontSize: 10.5, fontWeight: 650, color: "var(--color-delivered)" }}>gap row — flagged, not forced</span>}
              </span>
            </span>
            {d.openingPrice > 0 ? <Money gbp={d.openingPrice} size={13.5} /> : <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>unpriced</span>}
            <button type="button" onClick={() => setAuthorised(on(d.seq) ? authorised.filter((x) => x !== d.seq) : [...authorised, d.seq])}
              style={{ width: 34, height: 34, display: "grid", placeItems: "center", borderRadius: 10 }}
              aria-pressed={on(d.seq)} aria-label={`Authorise ${d.title}`}>
              <span style={{
                width: 22, height: 22, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center",
                background: on(d.seq) ? "var(--color-verified)" : "var(--color-surface)",
                border: on(d.seq) ? "none" : "2px solid var(--color-line)",
                transition: "background-color var(--d-fast) var(--ease-out)",
              }}>
                {on(d.seq) && <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2.6 6.2l2.3 2.3 4.5-5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </span>
            </button>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", maxWidth: "52ch", lineHeight: 1.45 }}>
          Nothing here reaches the Market until you authorise it. {authorised.length} of {drafts.length} ticked.
          Posting all of them keeps the order; posting some of them posts solo bricks.
        </span>
        <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Btn href="/make">Open it in the workshop</Btn>
          <Btn tone="brand" disabled={!authorised.length} onClick={() => setAuthorised(authorised)}>
            {authorised.length === drafts.length ? `Post the block · ${drafts.length} jobs`
              : authorised.length ? `Post ${authorised.length} as solo bricks` : "Tick what to post"}
          </Btn>
        </span>
      </div>
    </div>
  );
}
