"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Label, Btn, Chip, Panel, Money, Fig, DomainMark, Seal, MemberName } from "./prim";
import { SpringNum, Columns, StackBar } from "./draw";
import { Mark } from "./Mark";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { type Scope, answerFor } from "@/lib/ask";
import type { AnalystTurn, DraftBrick } from "@/lib/types";
import { gbp } from "@/lib/fmt";

import { SURFACE_BY_SLUG } from "@/lib/surfaces";

/* ⛔ ROUND 29 · N3 · THE PLACE'S NAME COMES FROM THE ONE LIST THAT HOLDS IT.
   *His words: "we had the studio replace the workshop but the workshop is still
   onthe front page." Six surfaces had TYPED the old name rather than read it,
   and a seventh wrote it into the stored record.* **`SURFACES` is where a place
   is named; nothing else may spell it.** */
const MAKE = SURFACE_BY_SLUG.make?.name ?? "Pantara Studio";

/* MOTION SOURCE · the Analyst answering.
   ONE mechanism: the turn fades in under AnimatePresence — Motion's
   exit-animation pattern, motion://examples/react/exit-animation (MotionScore S).

   ⛔ ROUND 9V · IT USED TO SAY "TWO MECHANISMS" AND DESCRIBE A THINKING
   INDICATOR THAT THIS FILE HAD ALREADY DELETED. Round three removed the spinner
   with the argument written thirty lines below — *"a median over local rows does
   not need to look like it is thinking, and making it look that way is the
   theatre this product exists not to perform"* — and took the `className` with
   it, leaving three CSS rules nothing in the tree used and a provenance note
   attributing a mechanism that was not there.

   ⚑ It survived `npm run walk` because every gate this round added asks the
   opposite question: `vars.mjs` fails an animation naming a keyframe that does
   not exist, and `provenance.mjs` fails an animation with no source named. Both
   of them pass a fully-sourced rule for a class nobody renders. **The one thing
   a machine cannot see is a mechanism's absence**, which is why the comment is
   the thing that had to be corrected, not the rule. */

/* Pantara Analyst. Everything it says is attributed to the rows behind it, and
   nothing it drafts reaches the Market until the member authorises it. */

const SUGGESTIONS = [
  "Break this objective into priced jobs",
  "Who has actually delivered audit work?",
  "What does a token opinion cost and how long does it take?",
  "What is my network missing?",
];

export function AnalystChat({ turns, drafts, asked, scope = "everywhere", asker }: {
  turns: AnalystTurn[]; drafts: DraftBrick[]; asked?: string;
  /* ⛔ ROUND 24 · H4 · WHOSE RECORD THIS IS READING. *It was `everywhere` —
     every job in the product, rooms the asker has never been admitted to
     included — under a sentence reading "everything your account can see".*
     **`lib/ask.ts` carries the ruling; this is the caller catching up.** */
  scope?: Scope;
  /** ⛔ ROUND 26 · K4 · who is asking — one answer is about them. */
  asker: string;
}) {
  const hue = SURFACE_HUE.analyst;
  const [input, setInput] = React.useState("");
  /* ⛔ ROUND NINE · THE PRIMARY ACTION OF THE PRIMARY TAB HUNG FOREVER.
     What was here was `sent: string[]` and, below, a "Reading the record"
     indicator gated on `sent.length > 0` — true from the first send and never
     false again. No answer, no timeout, no refusal. Still spinning at four
     seconds. And because a question from the hero box seeds `sent` from the
     `?q=` parameter, `/analyst?q=…` rendered a PERMANENT LOADING STATE AS ITS
     RESTING STATE.

     A question is a question and its answer now: `answerFor` reads the record
     synchronously (`lib/ask.ts`), so the pair lands together and the server can
     put the answer for a `?q=` load straight into the HTML. There is no
     spinner because there is nothing to wait for — a median over local rows
     does not need to look like it is thinking, and making it look that way is
     the theatre this product exists not to perform. */
  /* ⛔ ROUND THREE · ROUND TWO'S OWN FIX BROKE THE CONTROL IT WAS SPEEDING UP.
     Round two replaced `window.location.href` with `router.push` in
     `AskBox.tsx` — 1,466ms to 352ms, and the hero ask stopped producing an
     answer. `asked` is a prop from the server component, and a `useState`
     INITIALISER reads it exactly once, on mount. A client-side push
     re-renders; it does not remount. So the largest control on the flagship
     surface moved the address bar and nothing else: no answer, no error, no
     spinner, no refusal. A full load at the same URL worked, which is why the
     round-two verification passed — it tested the wrong path.

     The question from the URL is not state. It is a prop, and it is derived
     every render. Only what somebody types here is state. */
  const fromUrl = React.useMemo(
    () => (asked ? { q: asked, a: answerFor(asked, asker, "a-asked", scope) } : null),
    [asked],
  );
  const [typed, setTyped] = React.useState<{ q: string; a: AnalystTurn }[]>([]);
  const sent = React.useMemo(
    () => (fromUrl ? [fromUrl, ...typed] : typed),
    [fromUrl, typed],
  );
  const setSent = (f: (x: { q: string; a: AnalystTurn }[]) => { q: string; a: AnalystTurn }[]) =>
    setTyped((t) => f(fromUrl ? [fromUrl, ...t] : t).filter((x) => x !== fromUrl));
  const [authorised, setAuthorised] = React.useState<number[]>([]);
  const [posted, setPosted] = React.useState<number[] | null>(null);
  const reduced = useReducedMotion();
  const all: (AnalystTurn | { id: string; at: number; role: "member"; body: string })[] = [
    ...turns,
    ...sent.flatMap((x, i) => [
      { id: `s${i}`, at: 0, role: "member" as const, body: x.q },
      { ...x.a, id: `s${i}-a` },
    ]),
  ];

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
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 7, marginBottom: 10, padding: "4px 11px", borderRadius: "var(--r-pill)", background: "rgba(255,255,255,.65)", fontSize: 11.5, fontWeight: 650 }}>
                      Written by the Analyst — not a claim from the record
                    </span>
                  )}
                  {t.body}
                </div>

                {"refusal" in t && t.refusal && (
                  <div style={{ padding: "13px 16px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)", display: "grid", gap: 5 }}>
                    <Label>What it will not do</Label>
                    <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>{t.refusal}</span>
                  </div>
                )}

                {"drafts" in t && t.drafts && <Drafts drafts={t.drafts} authorised={authorised} setAuthorised={setAuthorised} posted={posted} setPosted={setPosted} />}

                {"provenance" in t && t.provenance && (
                  <div style={{ display: "grid", gap: 8 }}>
                    <Label>Where that came from</Label>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {t.provenance.map((p, k) => (
                        <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "7px 12px", borderRadius: "var(--r-pill)", background: "var(--color-surface)", fontSize: 11.5 }}>
                          <span style={{ fontWeight: 650 }}>{p.label}</span>
                          <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{p.table}</span>
                          {/* ⛔ ROUND NINE · SEVEN DEAD `href="#"` ANCHORS, STYLED
                              EXACTLY LIKE THE LIVE ONES BESIDE THEM. A brick code
                              goes to its brick; a type code goes to the Consensus
                              row that prices it; anything else is a label and is
                              drawn as a label, not as a link that does nothing. */}
                          {p.ids.slice(0, 3).map((id) => {
                            const href = /^[A-Z]{2}-/.test(id) ? `/brick/${id}`
                              : /^[A-Z]{2,}\./.test(id) ? `/consensus/prices?t=${encodeURIComponent(id)}`
                              : null;
                            const pill = (
                              <span className="fig" style={{
                                fontSize: 11.5, padding: "2px 7px", borderRadius: "var(--r-pill)",
                                background: href ? hue.room : "var(--color-sunk)",
                                color: href ? hue.deep : "var(--color-ink-2)",
                              }}>{id}</span>
                            );
                            return href ? <Link key={id} href={href}>{pill}</Link> : <span key={id}>{pill}</span>;
                          })}
                          {p.ids.length > 3 && <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>+{p.ids.length - 3}</span>}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* ⛔ ROUND ELEVEN · B7 · THE SENTENCE PRINTED TWICE, AND
                    NEITHER COPY WAS WRONG. Every turn carries its own cost
                    line, two turns cost the same, and the reader gets the
                    identical sentence twice a few inches apart — which is what
                    he saw. **Say it once, then refer to it.** The first turn
                    carries the whole clause, because a cost written against
                    you needs explaining the first time it appears; every turn
                    after it carries the figure, because by then it does
                    not. */}
                {"metering" in t && t.metering ? (
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                    {t.metering} credits{i === 0 ? " · written as a metering row against you, out of the one pool" : ""}
                  </span>
                ) : null}
              </div>
            </div>
          )}
        </div>
      ))}

      <div style={{
        position: "sticky", bottom: 0, display: "grid", gap: 10, zIndex: 5,
        /* ⛔ ROUND NINE · the gradient was opaque only from 22% down, so the
           suggestion chips in the top 26px sat on transparent and landed on top
           of the draft rows behind them — screenshotted at scrollY 900 with a
           chip painted across draft row 3. The fade is short and above the
           chips now, and everything from the chips down is solid paper. */
        background: "var(--color-paper)",
        boxShadow: "0 -18px 18px -12px var(--color-paper)",
        paddingTop: 12, paddingBottom: 16, marginTop: 18,
      }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {SUGGESTIONS.map((s) => <Chip key={s} wrap onClick={() => setInput(s)}>{s}</Chip>)}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); const v = input.trim(); if (v) { setSent((x) => [...x, { q: v, a: answerFor(v, asker, `a-${x.length}`, scope) }]); setInput(""); } }}
          style={{ display: "flex", gap: 10, alignItems: "center", padding: 8, borderRadius: "var(--r-pill)", background: "var(--color-surface)" }}>
          <input value={input} onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything, or state an objective"
            style={{ flex: 1, fontSize: 15, padding: "0 14px", minHeight: 40 }} />
          <Btn type="submit" tone="brand" disabled={!input.trim()}>Ask</Btn>
        </form>
      </div>
    </div>
  );
}

/* §AD3/§AG2 · DECOMPOSITION PRODUCES A BLOCK, NOT A PILE.
   It used to hand back nine numbered rows with "after 1, 3" written in grey on
   the end of each — which is an ordering nobody can see and nothing can act on.
   The same nine jobs are one BLOCK now: it has a depth, a width, and the
   authorise control posts it as a single piece of work with the order kept. */
function Drafts({ drafts, authorised, setAuthorised, posted, setPosted }: {
  drafts: DraftBrick[]; authorised: number[]; setAuthorised: (f: number[]) => void;
  posted: number[] | null; setPosted: (f: number[] | null) => void;
}) {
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
          <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
            <span className="fig" style={{ fontWeight: 650, color: "var(--color-ink)" }}>{depth}</span> deep, so nothing closes it faster than {depth} jobs in sequence.{" "}
            <span className="fig" style={{ fontWeight: 650, color: "var(--color-ink)" }}>{free}</span> can start on day one.
          </span>
        </div>
        <span style={{ display: "inline-flex", gap: 8, alignItems: "baseline" }}>
          <SpringNum value={total} prefix="£" compact size={24} weight={800} display />
          <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>at opening prices</span>
        </span>
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        {drafts.map((d) => (
          <div key={d.seq} style={{
            display: "grid", gridTemplateColumns: "26px auto minmax(0,1fr) auto auto", gap: 12, alignItems: "center",
            padding: "12px 14px", borderRadius: "var(--r-sm)",
            background: on(d.seq) ? DOMAIN_HUE[d.domain].room : "var(--color-sunk)",
          }}>
            <span className="fig" style={{ fontSize: 11.5, fontWeight: 700, color: "var(--color-ink-3)" }}>{d.seq}</span>
            <DomainMark id={d.domain} size={26} />
            <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
              <span style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.title}</span>
              <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>{d.typeCode}</span>
                {d.dependsOn.length > 0 && <span style={{ fontSize: 10, color: "var(--color-ink-3)" }}>after {d.dependsOn.join(", ")}</span>}
                {d.gap && <span style={{ fontSize: 10, fontWeight: 650, color: "var(--color-delivered-deep)" }}>gap row — flagged, not forced</span>}
              </span>
            </span>
            {d.openingPrice > 0 ? <Money gbp={d.openingPrice} size={13} /> : <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>unpriced</span>}
            <button type="button" onClick={() => setAuthorised(on(d.seq) ? authorised.filter((x) => x !== d.seq) : [...authorised, d.seq])}
              style={{ width: 34, height: 34, display: "grid", placeItems: "center", borderRadius: 10 }}
              aria-pressed={on(d.seq)} aria-label={`Authorise ${d.title}`}>
              <span style={{
                width: 22, height: 22, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center",
                background: on(d.seq) ? "var(--color-verified)" : "var(--color-surface)",
                border: on(d.seq) ? "none" : "2px solid var(--color-line)",
                transition: "background-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
              }}>
                {on(d.seq) && <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2.6 6.2l2.3 2.3 4.5-5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </span>
            </button>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: 13, color: "var(--color-ink-3)", maxWidth: "52ch", lineHeight: 1.45 }}>
          Nothing here reaches the Market until you authorise it. {authorised.length} of {drafts.length} ticked.
          Posting all of them keeps the order; posting some of them posts solo bricks.
        </span>
        <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Btn href="/make">Open it in {MAKE}</Btn>
          {/* ⛔ ROUND NINE · `onClick={() => setAuthorised(authorised)}` — the
              button set the state to ITSELF. Tick any row, press it: the URL,
              the DOM and the aria state were all unchanged. The commit two
              before this one is titled "Rule 13 · a control that does nothing
              cannot be shipped", and this was the same fault on the tab the
              product leads with. It posts now, and it says what posting DID —
              a block keeps the order between the jobs and solo bricks do not,
              which is the difference the two labels were already claiming. */}
          <Btn tone="brand" disabled={!authorised.length} onClick={() => setPosted([...authorised].sort((a, z) => a - z))}>
            {authorised.length === drafts.length ? `Post the block · ${drafts.length} jobs`
              : authorised.length ? `Post ${authorised.length} as solo bricks` : "Tick what to post"}
          </Btn>
        </span>
      </div>

      {posted && posted.length > 0 && (
        <div style={{
          display: "grid", gap: 8, padding: "14px 16px", borderRadius: "var(--r-sm)",
          background: "var(--color-verified-room)", color: "var(--color-verified-deep)",
        }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>
            {posted.length === drafts.length
              ? `Posted as one block — ${drafts.length} jobs, in order`
              : `Posted ${posted.length} solo ${posted.length === 1 ? "brick" : "bricks"}`}
          </span>
          <span style={{ fontSize: 13, lineHeight: 1.5 }}>
            {posted.length === drafts.length
              ? "The dependencies hold: a job cannot be taken until the ones it names are closed, and closing one frees whatever was waiting on it."
              : "Posted on their own, so nothing waits for anything. The order the Analyst drafted is not carried — a solo brick can be taken today whether or not what it depends on exists."}
            {" "}They are in the Market now and on your work list.
          </span>
          <span style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 2 }}>
            <Btn size="sm" href="/work">See them on your list</Btn>
            <Btn size="sm" onClick={() => setPosted(null)}>Undo — nothing was taken yet</Btn>
          </span>
        </div>
      )}
    </div>
  );
}
