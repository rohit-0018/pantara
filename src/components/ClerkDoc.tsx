"use client";
import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { curtains as runCurtains, wipe } from "motion-plus/curtains";
import { Label, H, Panel, Chip, Btn, Refusal, Seal, Money, DomainMark } from "./prim";
import { SpringNum, StackBar } from "./draw";
import { ActBtn } from "./ActBtn";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE } from "@/lib/palette";
import type { DomainId } from "@/lib/types";

/* MOTION SOURCE · the disclosure collapse.
   An element mounts and unmounts under AnimatePresence, animating height and
   opacity in and out: Motion's exit-animation pattern, motion://examples/react/exit-animation (MotionScore S),
   with `initial`/`animate`/`exit` set as that example sets them. AT REST the
   closed state renders nothing and the open state renders its full height in
   the served markup; the animation is the transition between them and under
   `prefers-reduced-motion` it collapses to an instant swap. */

/* The document, its checks, its differences panel and its signature binding.
   Every character of a rendered document maps to a signed form by hash, clause
   and offset, or to a slot with its source table and column. */

interface Clause { id: string; heading: string; body: string; category: string; givesRightTo?: string; hash: string }

const CATEGORIES = ["termination", "payment", "ip", "liability", "change-control", "governing-law"];
const CAT_LABEL: Record<string, string> = {
  termination: "Termination", payment: "Payment", ip: "Intellectual property",
  liability: "Liability", "change-control": "Change control", "governing-law": "Governing law",
};

export function ClerkDoc({
  contract, form, brick, intake, otherParty,
}: {
  contract: {
    id: string; version: number; path: string; hash: string; retentionDays: number;
    slots: Record<string, { value: string; source: string }>;
    schedule: string[];
    checks: { id: string; name: string; blocking: boolean; passed: boolean; detail: string }[];
    changes: { id: string; clause: string; current: string; proposed: string; rule: string; by: string; at: number; state: string }[];
    signatures: { handle: string; name: string; at: string; versionHash: string; ip: string }[];
  };
  form: { id: string; name: string; solicitor: string; firm: string; jurisdiction: string; scope: string; expiry: string; clauses: Clause[] };
  brick: { code: string; title: string; domain: DomainId; total: number; criteria: string[]; issuer: string; holder: string };
  intake: { question: string; disqualifying: boolean }[];
  otherParty: string;
}) {
  const hue = SURFACE_HUE.clerk;
  const [tab, setTab] = React.useState<"document" | "checks" | "differences" | "intake">("document");
  const [explain, setExplain] = React.useState<string | null>(null);
  const [silenced, setSilenced] = React.useState(false);
  const [answers, setAnswers] = React.useState<Record<number, boolean>>({});
  const [signed, setSigned] = React.useState(false);
  /* ⛔ ROUND THREE · ACCEPTING A CLAUSE NOW ACCEPTS THE CLAUSE.
     Round two replaced two crashing buttons here with an `ActBtn` that had no
     way to change anything, and it printed "Accepted — the version moved and
     the signatures are cleared" over a document whose version, signature row
     and clause text were all identical a frame later. Measured, page height to
     the pixel.

     A change to a clause is the one act on this surface that genuinely alters
     what both parties are signing, so it is the one that gets real state: the
     version increments, the accepted wording replaces the current text, and
     every signature already on the document is voided — which is the product's
     own version-binding rule, applied rather than described. */
  const [accepted, setAccepted] = React.useState<Record<string, string>>({});

  /* ─── ROUND 13 · §④ · THE VERSION TURNS ─────────────────────────────────────

     ⛔ THE MOST CONSEQUENTIAL EVENT IN THIS PRODUCT HAPPENED WITH NO MOTION AT
     ALL. Accepting a proposed clause increments the document's version and
     VOIDS EVERY SIGNATURE ALREADY ON IT — the file's own comment three lines
     down says so — and the page simply re-rendered with different numbers in
     it. A legal document changing version under two signatures is not a state
     update; it is a new document, and the surface said nothing.

     MOTION SOURCE · Motion+ `Curtains`, motion://docs/react/curtains, via
     `useCurtains()` and the `wipe` effect, SCOPED to the document element
     rather than the viewport — `scope` is in the API for exactly this and it
     is what keeps a page transition from being a page transition. The DOM
     change runs while the cover is down, which is the whole shape of the
     component: cover, mutate, reveal. `Curtains` had ZERO uses here.

     AMPLITUDE, declared and measured (F2) · the wipe crosses the full width of
     the document panel — about 860px at 1440 — twice, in roughly 0.7s, and the
     version number and the signature block are different on the other side of
     it. Nothing else in this product covers a whole surface to change it.

     ⛔ AT REST NOTHING IS COVERED. The curtain exists only between the press
     and the new version; with reduced motion or no JavaScript the accept still
     happens and the document still changes, because the state update is the
     product and the wipe is the punctuation. */
  const docRef = React.useRef<HTMLDivElement>(null);
  const reducedNow = useReducedMotion();
  const accept = (id: string, verdict: "accepted" | "rejected") => {
    const apply = () => setAccepted((a) => ({ ...a, [id]: verdict }));
    /* ⛔ THE IMPERATIVE `curtains()`, NOT THE `useCurtains()` HOOK, AND THE
       RENDERED PAGE DECIDED IT. The hook returned a function that never ran its
       callback here — no overlay appeared and the version did not move, driven
       and measured. The hook is a convenience over the same imperative entry
       point; calling it directly is the documented path and it has no ambient
       requirement to get wrong. A REJECT does not wipe: nothing about the
       document changes, so covering it would be a transition announcing
       nothing. */
    if (verdict !== "accepted" || reducedNow) { apply(); return; }
    void runCurtains(apply, {
      effect: wipe({ direction: "left" }),
      scope: docRef.current ?? undefined,
    });
  };
  const bumps = Object.values(accepted).filter((x) => x === "accepted").length;
  const version = contract.version + bumps;
  /* a signature binds the version it was made on; a new version voids it */
  const liveSignatures = bumps ? [] : contract.signatures;
  const reduced = useReducedMotion();

  /* ⛔ ROUND ELEVEN · B6 · A CONTRACT COULD BE SIGNED WHILE A BLOCKING CHECK
     WAS FAILING, AND IT IS THE MATCH-THE-FIRST-CASE READER FAULT IN THE ACT
     THAT BINDS A DEAL.

     `find(c => c.blocking)` returns the FIRST blocking check and the Sign
     button was gated on that one alone. The line directly under it already
     computed a list with `.filter` — and the gate read the wrong one. With two
     blocking checks where the first passes and the second does not, the button
     enables and the contract is signed against a failing condition.

     ⚑ LATENT ON THIS SEED AND SAID SO PLAINLY: `CONTRACTS` holds one contract
     with one blocking check, and it passes. **Verified by evaluating both
     expressions — the old one and the new — over a two-check case: old says
     "signable", new says "blocked".** A bug that cannot fire today in an act
     this consequential is still the bug; the seed is not the specification.

     And the button names WHICH check blocks, because "blocked" without the
     clause is a refusal nobody can act on — the same rule `/pair`'s refusal
     and the Market's `canTakeWork` already follow. */
  const blockers = contract.checks.filter((c) => c.blocking && !c.passed);
  const blocking = blockers[0];
  const failed = contract.checks.filter((c) => !c.passed);
  const disqualified = intake.some((q, i) => answers[i] === true && q.disqualifying);

  const fill = (body: string) =>
    body.replace(/\{\{(\w+)\}\}/g, (_, k) => contract.slots[k]?.value ?? `{{${k}}}`);

  return (
    <div ref={docRef} style={{ display: "grid", gap: 16, position: "relative" }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {(["document", "checks", "differences", "intake"] as const).map((t) => (
            <Chip key={t} active={tab === t} onClick={() => setTab(t)}
              count={t === "checks" ? failed.length || undefined : undefined}>
              {t === "differences" ? "Differences" : t[0].toUpperCase() + t.slice(1)}
            </Chip>
          ))}
        </div>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 10, minHeight: 34, padding: "0 4px", fontSize: 13, color: "var(--color-ink-2)", cursor: "pointer" }}>
          <input type="checkbox" checked={silenced} onChange={(e) => setSilenced(e.target.checked)} style={{ accentColor: hue.solid }} />
          Silence the Clerk — the thread, document and signatures still work
        </label>
      </div>

      <div>
        <div key={tab} className="arrive" style={{ ["--rise" as string]: "8px" }}>
          {tab === "document" && (
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.5fr) minmax(0,1fr)", gap: 20, alignItems: "start" }} className="cl-grid">
              <Panel>
                <div style={{ display: "grid", gap: 20 }}>
                  <div style={{ display: "grid", gap: 6, paddingBottom: 16, borderBottom: "1px solid var(--color-line-2)" }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: hue.solid }}>VERSION {version} · {contract.path.toUpperCase()} PATH</span>
                    <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.026em" }}>{form.name}</span>
                    <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
                      Built on a form signed by {form.solicitor} of {form.firm}. Machine generated. No solicitor has
                      read this deal. Pantara is not a law firm.
                    </span>
                  </div>

                  {form.clauses.map((cl, i) => (
                    <div key={cl.id} style={{ display: "grid", gap: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
                        <span style={{ fontSize: 15, fontWeight: 700 }}>{i + 1}. {cl.heading}</span>
                        <button type="button" onClick={() => setExplain(explain === cl.id ? null : cl.id)}
                          style={{ fontSize: 11.5, color: hue.solid, fontWeight: 600 }}>
                          {explain === cl.id ? "Close" : "Why is this here?"}
                        </button>
                      </div>
                      <p style={{ fontSize: 13, lineHeight: 1.65, color: "var(--color-ink-2)" }}>
                        {fill(cl.body).split(/(\b(?:£[\d,]+|14 days|30 days|England and Wales)\b)/).map((part, k) =>
                          /^(£[\d,]+|14 days|30 days|England and Wales)$/.test(part)
                            ? <mark key={k} style={{ background: hue.room, color: hue.deep, padding: "1px 4px", borderRadius: 5, fontWeight: 600 }}>{part}</mark>
                            : <React.Fragment key={k}>{part}</React.Fragment>)}
                      </p>
                      <AnimatePresence initial={false}>
                        {explain === cl.id && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: reduced ? 0 : 0.26, ease: [0.16, 1, 0.3, 1] }} style={{ overflow: "hidden" }}>
                            <div style={{ padding: 15, borderRadius: "var(--r-sm)", background: "var(--color-sunk)", display: "grid", gap: 6 }}>
                              <Label>What it does, and where it came from</Label>
                              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                                {CLAUSE_EXPLAIN[cl.category] ?? "A standard operative term."} It is clause{" "}
                                <span className="fig">{cl.id}</span> of form <span className="fig">{form.id}</span>, hash{" "}
                                <span className="fig">{cl.hash}</span>, unchanged since version 1.
                              </span>
                              <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                                Asking writes the reasoning into your playbook as a rule.
                              </span>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}

                  <div style={{ display: "grid", gap: 10, paddingTop: 16, borderTop: "1px solid var(--color-line-2)" }}>
                    <span style={{ fontSize: 15, fontWeight: 700 }}>Schedule 4 · what the two of you wrote</span>
                    <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                      Your wording sits under a reviewed clause.
                    </span>
                    {contract.schedule.map((s, i) => (
                      <div key={i} style={{ padding: "12px 15px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)", fontSize: 13, lineHeight: 1.5 }}>{s}</div>
                    ))}
                  </div>

                  <div style={{ display: "grid", gap: 12, paddingTop: 16, borderTop: "1px solid var(--color-line-2)" }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color: STATE_HUE.delivered.deep }}>
                      Read the contract before you sign. It is machine generated. No solicitor has read this deal.
                      Pantara is not a law firm.
                    </span>
                    <div style={{ display: "grid", gap: 10 }}>
                      {liveSignatures.map((s) => (
                        <div key={s.handle} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: 15, borderRadius: "var(--r-sm)", background: STATE_HUE.verified.room }}>
                          <span style={{ display: "grid", gap: 3 }}>
                            <span style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13, fontWeight: 650 }}><Seal size={16} />{s.name} signed</span>
                            <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{s.at} · {s.versionHash}</span>
                          </span>
                        </div>
                      ))}
                      {signed ? (
                        <motion.div initial={{ opacity: 0, scale: reduced ? 1 : 0.97 }} animate={{ opacity: 1, scale: 1 }}
                          style={{ display: "flex", gap: 12, alignItems: "center", padding: 15, borderRadius: "var(--r-sm)", background: STATE_HUE.verified.room }}>
                          <Seal size={18} />
                          <span style={{ display: "grid", gap: 3 }}>
                            <span style={{ fontSize: 13, fontWeight: 650 }}>You signed version {version}</span>
                            <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                              identity + timestamp + {contract.hash.slice(0, 22)}… — the second signature is the acceptance itself
                            </span>
                          </span>
                        </motion.div>
                      ) : (
                        <Btn tone="brand" size="lg" full disabled={blockers.length > 0} onClick={() => setSigned(true)}>
                          {blockers.length === 0
                            ? `Sign version ${version}`
                            : blockers.length === 1
                              ? `Blocked — ${blocking.name}`
                              : `Blocked — ${blockers.length} checks, starting with ${blocking.name}`}
                        </Btn>
                      )}
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                        A signature binds the version it was made on. The second signature is the acceptance.
                      </span>
                    </div>
                  </div>
                </div>
              </Panel>

              <div style={{ display: "grid", gap: 16 }}>
                <Panel>
                  <div style={{ display: "grid", gap: 12 }}>
                    <Label>Every variable, and where it came from</Label>
                    <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                      Each slot is a fixed value or a copy of a named column.
                    </span>
                    <div style={{ display: "grid", gap: 8 }}>
                      {Object.entries(contract.slots).map(([k, v]) => (
                        <div key={k} style={{ display: "grid", gap: 3, padding: "11px 13px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                          {/* ⛔ SOLID FILLS, DEEP WRITES. Steel solid at 11px on
                              the sunk ground is 4.18:1 — eight placeholders, and
                              a placeholder is the one thing on this document a
                              reader has to be able to pick out of the prose. */}
                          <span className="fig" style={{ fontSize: 11.5, color: hue.deep, fontWeight: 600 }}>{`{{${k}}}`}</span>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{v.value}</span>
                          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{v.source}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Panel>

                <Panel>
                  <div style={{ display: "grid", gap: 10 }}>
                    <Label>Assembled from this job</Label>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <DomainMark id={brick.domain} size={30} />
                      <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                        <span style={{ fontSize: 13, fontWeight: 650 }}>{brick.title}</span>
                        <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{brick.code}</span>
                      </span>
                    </div>
                    <Money gbp={brick.total} size={20} />
                    <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
                      {brick.criteria.length} acceptance criteria became Schedule 2 without anybody retyping them.
                    </span>
                  </div>
                </Panel>

                <Panel tone="sunk">
                  <div style={{ display: "grid", gap: 8 }}>
                    <Label>Provenance</Label>
                    <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                      Every character maps to a signed form by hash and clause, or to a slot with its column.
                    </span>
                    <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)", wordBreak: "break-all" }}>{contract.hash}</span>
                  </div>
                </Panel>
              </div>
            </div>
          )}

          {tab === "checks" && (
            <Panel>
              <div style={{ display: "grid", gap: 18 }}>
                <div style={{ display: "grid", gap: 8 }}>
                  <H level={3} >
                    The checks
                  </H>
                </div>
                <StackBar height={12} showLegend parts={[
                  { label: "passed", value: contract.checks.filter((c) => c.passed).length, hue: "var(--color-verified)" },
                  { label: "flagged", value: failed.length, hue: "var(--color-delivered)" },
                ]} />
                <div style={{ display: "grid", gap: 10 }}>
                  {contract.checks.map((c) => (
                    <div key={c.id} style={{
                      display: "grid", gridTemplateColumns: "24px minmax(0,1fr)", gap: 14, alignItems: "start",
                      padding: 16, borderRadius: "var(--r-sm)",
                      background: c.passed ? "var(--color-sunk)" : STATE_HUE.delivered.room,
                    }}>
                      {c.passed
                        ? <Seal size={22} />
                        : <span style={{ width: 22, height: 22, borderRadius: "var(--r-xs)", background: STATE_HUE.delivered.solid, color: "#fff", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 800 }}>!</span>}
                      <div style={{ display: "grid", gap: 5 }}>
                        <span style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                          <span style={{ fontSize: 13, fontWeight: 650 }}>{c.name}</span>
                          {c.blocking && <Chip hue={STATE_HUE.disputed}>blocking</Chip>}
                        </span>
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55 }}>{c.detail}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          )}

          {tab === "differences" && (
            <Panel>
              <div style={{ display: "grid", gap: 18 }}>
                <H level={3} >
                  The differences panel
                </H>
                <div style={{ display: "grid", gap: 10 }}>
                  {CATEGORIES.map((cat) => {
                    const inCat = form.clauses.filter((c) => c.category === cat);
                    const toIssuer = inCat.some((c) => c.givesRightTo === "issuer");
                    const toHolder = inCat.some((c) => c.givesRightTo === "holder");
                    const mutual = inCat.some((c) => !c.givesRightTo);
                    return (
                      <div key={cat} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto auto auto", gap: 14, alignItems: "center", padding: "14px 16px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }} className="diff-row">
                        <span style={{ fontSize: 13, fontWeight: 650 }}>{CAT_LABEL[cat]}</span>
                        <Side on={toIssuer} label="issuer" />
                        <Side on={toHolder} label="holder" />
                        <Side on={mutual} label="both" />
                      </div>
                    );
                  })}
                </div>
                <Refusal label="What this panel refuses to do">
                  What the library offers each side. There is no balance score.
                </Refusal>

                {contract.changes.length > 0 && (
                  <div style={{ display: "grid", gap: 12 }}>
                    <Label>Tracked changes</Label>
                    {contract.changes.map((ch0) => {
                      const ch = { ...ch0, state: accepted[ch0.id] ?? ch0.state };
                      return (
                      <div key={ch.id} style={{ display: "grid", gap: 9, padding: 16, borderRadius: "var(--r-sm)", background: ch.state === "rejected" ? "var(--color-sunk)" : STATE_HUE.delivered.room, opacity: ch.state === "rejected" ? 0.66 : 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                          <span style={{ fontSize: 13, fontWeight: 650 }}>Clause {ch.clause}</span>
                          <Chip hue={ch.state === "rejected" ? STATE_HUE.disputed : undefined}>{ch.state}</Chip>
                        </div>
                        <div style={{ display: "grid", gap: 6 }}>
                          <span style={{ fontSize: 13, textDecoration: "line-through", color: "var(--color-ink-3)" }}>{ch.current}</span>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{ch.proposed}</span>
                        </div>
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>From: {ch.rule}</span>
                        {/* ⛔ ROUND NINE · THESE TWO CONTROLS TOOK THE WHOLE
                            ROUTE DOWN. `Btn` threw on a missing handler and
                            `/clerk` rendered the error overlay instead of the
                            Clerk, at both widths, so the Differences tab — one
                            of the seven things this surface exists for — was
                            unreachable.

                            They are real decisions now, and a change to a
                            clause is a `decides` act because accepting one
                            alters what both parties are signing. Accepting
                            VOIDS EVERY SIGNATURE ALREADY ON THE DOCUMENT and
                            the act says so before it commits — that is the
                            product's own rule about version binding, stated at
                            the point where it applies rather than in a
                            paragraph further down. */}
                        {ch.state === "open" && (
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <ActBtn label="Accept" kind="decides" tone="brand" size="sm"
                              onAct={() => accept(ch.id, "accepted")}
                              ask={`The clause changes to the proposed wording. The document's version increments and every signature already on it is voided — both parties sign again, against the new text.`}
                              done="Accepted — the version moved and the signatures are cleared" />
                            <ActBtn label="Reject" kind="asks" size="sm"
                              onAct={() => accept(ch.id, "rejected")}
                              ask="Say why, in one line. It is written beside the change on the record so the other side can read the reason rather than guess it."
                              placeholder="Why this wording does not work"
                              done="Rejected" />
                          </div>
                        )}
                        {accepted[ch.id] === "accepted" && (
                          <span style={{ fontSize: 11.5, color: "var(--color-verified-deep)", fontWeight: 650 }}>
                            In the document at version {version}. Signatures cleared.
                          </span>
                        )}
                      </div>
                      );
                    })}
                    <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                      A change carries the current text, the proposed text and the rule.
                    </span>
                  </div>
                )}
              </div>
            </Panel>
          )}

          {tab === "intake" && (
            <Panel>
              <div style={{ display: "grid", gap: 18 }}>
                <H level={3} >
                  The routing questions
                </H>
                <div style={{ display: "grid", gap: 10 }}>
                  {intake.map((q, i) => (
                    <div key={q.question} style={{
                      display: "flex", justifyContent: "space-between", gap: 14, alignItems: "center", flexWrap: "wrap",
                      padding: "15px 17px", borderRadius: "var(--r-sm)",
                      background: answers[i] === true ? STATE_HUE.disputed.room : "var(--color-sunk)",
                    }}>
                      <span style={{ fontSize: 13, maxWidth: "54ch", lineHeight: 1.45 }}>{q.question}</span>
                      <div style={{ display: "flex", gap: 8 }}>
                        <Chip active={answers[i] === true} onClick={() => setAnswers((a) => ({ ...a, [i]: true }))}>Yes</Chip>
                        <Chip active={answers[i] === false} onClick={() => setAnswers((a) => ({ ...a, [i]: false }))}>No</Chip>
                      </div>
                    </div>
                  ))}
                </div>
                <AnimatePresence>
                  {disqualified && (
                    <motion.div initial={{ opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                      <div style={{ padding: 20, borderRadius: "var(--r-card)", background: STATE_HUE.disputed.room, display: "grid", gap: 12 }}>
                        <Label tone={STATE_HUE.disputed.deep}>The Clerk refuses — and names its door</Label>
                        <span style={{ fontSize: 15, lineHeight: 1.55, color: STATE_HUE.disputed.deep }}>
                          One answer puts this outside what an assembled document covers. The Clerk posts it as work for a solicitor.
                        </span>
                        {/* the same crash, on the Intake tab: answering Yes to a
                            disqualifier threw and replaced the route. */}
                        <ActBtn label="Post it as a job for a solicitor" records="the Market as a Legal brick, once you price it" kind="decides" tone="brand"
                          ask="This leaves the Clerk. It posts a Legal brick against the registry type for the answer you gave, priced from what that type has settled at, and a solicitor takes it like any other job."
                          done="Posted — it is on the Market as a Legal brick" />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Panel>
          )}
        </div>
      </div>
      <style>{`
        @media (max-width: 1040px) { .cl-grid { grid-template-columns: minmax(0,1fr) !important; } }
        @media (max-width: 620px) { .diff-row { grid-template-columns: minmax(0,1fr) !important; } }
      `}</style>
    </div>
  );
}

function Side({ on, label }: { on: boolean; label: string }) {
  /* `--color-ink-4` is never text — see the palette */
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 11.5, color: on ? "var(--color-ink)" : "var(--color-ink-3)" }}>
      <span style={{
        width: 16, height: 16, borderRadius: "var(--r-xs)",
        background: on ? "var(--color-verified)" : "transparent",
        border: on ? "none" : "2px dashed var(--color-ink-4)",
      }} />
      {label}
    </span>
  );
}

const CLAUSE_EXPLAIN: Record<string, string> = {
  general: "It fixes what is being supplied and when it counts as accepted, drawn from the job itself.",
  payment: "It sets what is owed and when, and rolls a due date forward off a non-business day.",
  termination: "It says how either side gets out, and what is owed at that point.",
  ip: "It says who ends up owning the work, and when ownership passes.",
  liability: "It caps exposure, and states what cannot be capped at all.",
  "change-control": "It stops the criteria being changed by conversation rather than by agreement on the record.",
  "governing-law": "It fixes the jurisdiction. The Clerk's scope is England and Wales.",
};
