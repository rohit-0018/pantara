"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Label, H, Panel, Chip, Btn, Refusal, Seal, Money, DomainMark } from "./prim";
import { SpringNum, StackBar, Dial } from "./draw";
import { IdentitySquare } from "./IdentitySquare";
import { SURFACE_HUE, DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import type { DomainId } from "@/lib/types";

/* Onboarding. None of it is for display: every answer is a field that decides
   what a member is shown and what they may join. Each step persists, so leaving
   returns you to the step you stopped at rather than to the beginning. */

const STEPS = ["Handle", "Person or company", "Fields", "Capital", "Who sees you", "Your first screen"] as const;

export function Onboard({
  domains, societies, openCounts, clearsFor,
}: {
  domains: { id: DomainId; name: string; gloss: string; open: boolean }[];
  societies: { id: string; name: string; blurb: string; minDelivered: number; minStanding: number }[];
  openCounts: Record<string, number>;
  clearsFor: string[];
}) {
  const hue = SURFACE_HUE.onboarding;
  const [step, setStep] = React.useState(0);
  const [handle, setHandle] = React.useState("");
  const [kind, setKind] = React.useState<"person" | "organisation" | null>(null);
  const [picked, setPicked] = React.useState<DomainId[]>([]);
  const [capital, setCapital] = React.useState<string | null>(null);
  const [consent, setConsent] = React.useState<Record<string, string | null>>({ record: null, card: null, contact: null });
  const [finishedBy, setFinishedBy] = React.useState<"took" | "posted" | null>(null);
  const reduced = useReducedMotion();

  const done = [
    handle.length >= 3, kind !== null, picked.length > 0, capital !== null,
    Object.values(consent).every(Boolean), finishedBy !== null,
  ];
  const canNext = done[step];
  const complete = done.filter(Boolean).length;

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <Panel>
        <div style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", alignItems: "baseline" }}>
            <Label>Step {step + 1} of {STEPS.length} · {STEPS[step]}</Label>
            <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>
              Every step is saved as you go. Leave now and you come back here, not to the start.
            </span>
          </div>
          <StackBar height={8} total={STEPS.length} parts={[
            { label: "done", value: complete, hue: hue.solid },
            { label: "left", value: STEPS.length - complete, hue: "var(--color-sunk)" },
          ]} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {STEPS.map((s, i) => (
              <Chip key={s} active={step === i} onClick={() => setStep(i)}
                hue={done[i] ? STATE_HUE.verified : undefined}>{s}</Chip>
            ))}
          </div>
        </div>
      </Panel>

      <AnimatePresence mode="wait">
        <motion.div key={step}
          initial={{ opacity: 0, x: reduced ? 0 : 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduced ? 0 : -18 }}
          transition={{ duration: reduced ? 0.14 : 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          <Panel>
            <div style={{ display: "grid", gap: 20 }}>
              {step === 0 && (
                <Field title="Claim a handle" why="This becomes the key of every row you ever appear on — standing, confirmations, settlements all point at it. You claim it once and it cannot be transferred.">
                  <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 8, height: 52, padding: "0 20px", borderRadius: 99, background: "var(--color-sunk)", flex: 1, minWidth: 240 }}>
                      <span className="fig" style={{ fontSize: 17, color: "var(--color-ink-3)" }}>@</span>
                      <input value={handle} onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ""))}
                        placeholder="yourname" className="fig" style={{ flex: 1, fontSize: 17 }} />
                    </span>
                    {handle.length >= 3 && (
                      <motion.span initial={{ scale: reduced ? 1 : 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                        <IdentitySquare handle={handle} size={52} />
                      </motion.span>
                    )}
                  </div>
                  {handle.length >= 3 && (
                    <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>
                      Your mark is derived from the handle, so it is yours the moment the handle is.
                    </span>
                  )}
                </Field>
              )}

              {step === 1 && (
                <Field title="Are you a person or a company?" why="Settlement, entity checks and the company object all record a counterparty differently, so this is asked at the point of joining rather than guessed later.">
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                    {(["person", "organisation"] as const).map((k) => (
                      <button key={k} onClick={() => setKind(k)} style={{ textAlign: "left" }}>
                        <div style={{
                          padding: 20, borderRadius: "var(--r-card)", display: "grid", gap: 6,
                          background: kind === k ? hue.room : "var(--color-sunk)",
                          outline: kind === k ? `2px solid ${hue.solid}` : "none", outlineOffset: -2,
                        }}>
                          <span style={{ fontSize: 16, fontWeight: 700 }}>{k === "person" ? "A person" : "A company"}</span>
                          <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                            {k === "person" ? "You settle as yourself." : "You settle as an entity, and it will need an entity check before it can be paid."}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </Field>
              )}

              {step === 2 && (
                <Field title="What do you work in?" why="These come from the same fixed list the Market filters on, so what you declare is directly comparable with a job's own field. It is not a text box.">
                  <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
                    {domains.map((d) => (
                      <Chip key={d.id} hue={picked.includes(d.id) ? undefined : DOMAIN_HUE[d.id]} active={picked.includes(d.id)}
                        count={openCounts[d.id]}
                        onClick={() => setPicked((p) => p.includes(d.id) ? p.filter((x) => x !== d.id) : [...p, d.id])}>
                        {d.name}
                      </Chip>
                    ))}
                  </div>
                  {picked.length > 0 && (
                    <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
                      Your first screen will open on{" "}
                      <strong style={{ fontWeight: 700 }}>{picked.reduce((t, d) => t + (openCounts[d] ?? 0), 0)} open jobs</strong> in those fields.
                    </span>
                  )}
                </Field>
              )}

              {step === 3 && (
                <Field title="What capital is behind you?" why="A band, not a balance — and only the band is ever exposed. Room doors and capital filters test against it.">
                  <div style={{ display: "grid", gap: 10 }}>
                    {["None declared", "Under £50k", "£50k – £250k", "£250k – £1m", "£1m – £10m", "Over £10m"].map((c) => (
                      <button key={c} onClick={() => setCapital(c)} style={{ textAlign: "left" }}>
                        <div style={{
                          padding: "15px 18px", borderRadius: "var(--r-sm)", display: "flex", justifyContent: "space-between", alignItems: "center",
                          background: capital === c ? hue.room : "var(--color-sunk)",
                        }}>
                          <span style={{ fontSize: 14.5, fontWeight: 600 }}>{c}</span>
                          {capital === c && <Seal size={18} />}
                        </div>
                      </button>
                    ))}
                  </div>
                </Field>
              )}

              {step === 4 && (
                <Field title="Who can see you, and who can reach you?" why="There is no permissive default here. Nothing is chosen for you, and you cannot move on until you have chosen — because silence would otherwise become consent.">
                  <div style={{ display: "grid", gap: 16 }}>
                    {[
                      { k: "record", label: "Your record of confirmed work", opts: ["Anyone", "People we both know", "One room", "Only me"] },
                      { k: "card", label: "Your personal card", opts: ["Anyone", "People we both know", "One room", "Only me"] },
                      { k: "contact", label: "Who may contact you", opts: ["Anyone", "People we both know", "One room", "Nobody"] },
                    ].map((f) => (
                      <div key={f.k} style={{ display: "grid", gap: 9 }}>
                        <span style={{ fontSize: 14, fontWeight: 650 }}>{f.label}</span>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {f.opts.map((o) => (
                            <Chip key={o} active={consent[f.k] === o} onClick={() => setConsent((c) => ({ ...c, [f.k]: o }))}>{o}</Chip>
                          ))}
                        </div>
                      </div>
                    ))}
                    {!Object.values(consent).every(Boolean) && (
                      <Refusal label="Nothing is pre-selected">
                        Consent that was never given is not consent. Choose all three.
                      </Refusal>
                    )}
                  </div>
                </Field>
              )}

              {step === 5 && (
                <Field title="Your first screen is already full" why="You arrive in a Market filtered to what you declared, and in the rooms whose doors you already clear. You are not shown an empty state and asked to fill it.">
                  <div style={{ display: "grid", gap: 16 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                      <Stat v={picked.reduce((t, d) => t + (openCounts[d] ?? 0), 0)} l="jobs waiting in your fields" hue={hue.solid} />
                      <Stat v={clearsFor.length} l="rooms you already clear" hue={SURFACE_HUE.societies.solid} />
                      <Stat v={0} l="confirmed deliveries" hue="var(--color-ink-4)" empty />
                    </div>

                    <div style={{ padding: 18, borderRadius: "var(--r-card)", background: "var(--color-sunk)", display: "grid", gap: 10 }}>
                      <Label>What your record says on day one</Label>
                      <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
                        <Dial score={0} lo={0} hi={0} size={96} empty />
                        <span style={{ fontSize: 14, color: "var(--color-ink-2)", lineHeight: 1.55, maxWidth: "44ch" }}>
                          <strong style={{ fontWeight: 700 }}>No record yet</strong> — not a low score. An absent history and a poor
                          one are different facts, and Pantara refuses to blur them. You start blank, not at the bottom.
                        </span>
                      </div>
                    </div>

                    <div style={{ display: "grid", gap: 10 }}>
                      <Label>Onboarding finishes when you do one of these</Label>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
                        {([["took", "Take your first job"], ["posted", "Post your first ask"]] as const).map(([k, l]) => (
                          <button key={k} onClick={() => setFinishedBy(k)} style={{ textAlign: "left" }}>
                            <div style={{
                              padding: 20, borderRadius: "var(--r-card)", display: "grid", gap: 6,
                              background: finishedBy === k ? STATE_HUE.verified.room : "var(--color-sunk)",
                              outline: finishedBy === k ? "2px solid var(--color-verified)" : "none", outlineOffset: -2,
                            }}>
                              <span style={{ fontSize: 16, fontWeight: 700 }}>{l}</span>
                              <span style={{ fontSize: 12.5, color: "var(--color-ink-2)" }}>
                                The record notes which of the two it was.
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <Panel tone="sunk">
                      <div style={{ display: "grid", gap: 7 }}>
                        <Label>What is not asked yet</Label>
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                          Identity and entity checks happen at your first settlement or first earning — not now. You can
                          browse, post and claim before anybody has seen a document, and the check itself takes about
                          two minutes.
                        </span>
                      </div>
                    </Panel>
                  </div>
                </Field>
              )}

              <div style={{ display: "flex", gap: 10, justifyContent: "space-between", flexWrap: "wrap", paddingTop: 4 }}>
                <Btn onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>Back</Btn>
                {step === STEPS.length - 1
                  ? <Btn tone="brand" href="/market" disabled={!canNext}>Go to your Market</Btn>
                  : <Btn tone="brand" onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
                      {canNext ? "Next" : `Answer this first`}
                    </Btn>}
              </div>
            </div>
          </Panel>
        </motion.div>
      </AnimatePresence>

      {clearsFor.length > 0 && step >= 3 && (
        <Panel hue={SURFACE_HUE.societies}>
          <div style={{ display: "grid", gap: 10 }}>
            <Label tone={SURFACE_HUE.societies.deep}>Rooms whose door you already clear</Label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {clearsFor.map((s) => <Chip key={s} href={`/society/${s}`}>{societies.find((x) => x.id === s)?.name ?? s}</Chip>)}
            </div>
            <span style={{ fontSize: 12.5, lineHeight: 1.45 }}>
              Drawn from admission rules you already satisfy, not from a list of everything that exists.
            </span>
          </div>
        </Panel>
      )}
    </div>
  );
}

function Field({ title, why, children }: { title: string; why: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "grid", gap: 7 }}>
        <h2 style={{ fontSize: 24, fontWeight: 700, letterSpacing: "-0.028em" }}>{title}</h2>
        <p style={{ fontSize: 14, color: "var(--color-ink-2)", lineHeight: 1.55, maxWidth: "68ch" }}>{why}</p>
      </div>
      {children}
    </div>
  );
}

function Stat({ v, l, hue, empty }: { v: number; l: string; hue: string; empty?: boolean }) {
  return (
    <div style={{ padding: 18, borderRadius: "var(--r-sm)", background: "var(--color-sunk)", display: "grid", gap: 4 }}>
      {empty
        ? <span className="display" style={{ fontSize: 28, color: "var(--color-ink-4)" }}>None</span>
        : <SpringNum value={v} size={28} weight={800} display tone={hue} />}
      <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.35 }}>{l}</span>
    </div>
  );
}
