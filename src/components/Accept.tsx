"use client";
import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Label, Btn, Chip, DomainMark } from "./prim";
import { DOMAIN_HUE } from "@/lib/palette";
import { TIMING_LABEL, ASSET_LABEL } from "@/lib/types";
import type { Acceptance, AssetKind, DomainId, PaymentTiming } from "@/lib/types";
import { readAcceptance, writeAcceptance, defaultAcceptance, designatedCount, designatedFor } from "@/lib/accept";
import { BrickRow } from "./brick";
import { H, Empty } from "./prim";
import { gbp } from "@/lib/fmt";

/* ─── §AE4 · THE STANDING DECLARATION ────────────────────────────────────────

   "Where you can say what you want to accept, which is important for matching
   and designated bricks which are matched to you based off what you want to do."

   Composition from the same Zapier reference (refero 37c85124, opened): stacked
   configuration sections divided by hairlines, each with a heading, one line of
   plain help, and its controls — and a live count of what the settings actually
   catch, which is Zapier's "Test" tab turned into something honest.

   ⛔ THE FORM OPENS ON THE TRUTH. Its default is read from what this member has
   actually delivered, so it is never blank and nothing in it was invented. It
   is stored in the browser, like the rail: what work somebody wants is a
   preference, not a record.

   ⛔ AND IT IS CORRECT AT REST. The server renders the seeded default and the
   count that goes with it; the browser's saved copy replaces it after mount if
   there is one. Nothing is hidden until an effect runs.                      */

export function AcceptForm({
  seeded, domains, assets, count,
}: {
  seeded: Acceptance;
  domains: DomainId[];
  assets: AssetKind[];
  /** what the seeded declaration catches, computed on the server — the resting
      value, replaced the moment the member changes a clause */
  count: number;
}) {
  const reduced = useReducedMotion();
  const [a, setA] = React.useState<Acceptance>(seeded);
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => { setA(readAcceptance(seeded.handle)); }, [seeded.handle]);

  const set = (p: Partial<Acceptance>) => { setA((x) => ({ ...x, ...p })); setSaved(false); };
  const toggle = <K extends "domains" | "assets" | "timings">(k: K, v: Acceptance[K][number]) =>
    set({ [k]: (a[k] as unknown[]).includes(v) ? (a[k] as unknown[]).filter((x) => x !== v) : [...(a[k] as unknown[]), v] } as unknown as Partial<Acceptance>);

  const save = () => { writeAcceptance({ ...a, updatedAt: Date.now() }); setSaved(true); };

  /* ⛔ ROUND THREE B5 · THE COUNT DID NOT MOVE, AND IT WAS WORSE THAN A STALE
     NUMBER. Two decisive tests, measured:

       1. Turn four of the five fields off, INCLUDING Token. The count stayed 6,
          the six designated rows were unchanged, and the top row was still
          TK-0136 — a Token job. The panel recommended work in a field the form
          directly above it says you refuse.
       2. Press the master Off. The line correctly flipped to "Nothing is being
          matched to you." — and SIX JOB ROWS STILL RENDERED BELOW IT, under the
          heading "Designated to you".

     Both `count` and `designated` were server props from
     `defaultAcceptance(ME)`, computed before the member's own declaration
     exists. And `writeAcceptance` dispatches `pantara:accept` —
     `grep -rn "pantara:accept" src/` returns exactly one line, the dispatch.
     ZERO listeners in the entire tree. SPEC §8 requires a live count; there was
     none.

     `designatedCount` and `designatedFor` are pure functions over `BRICKS`, so
     they run here on the live declaration. The server's figure is still the
     resting value — correct before any script runs — and it is replaced the
     moment a clause changes, which is the whole point of a declaration you can
     see the consequences of. */
  const liveCount = React.useMemo(() => (a === seeded ? count : designatedCount(a)), [a, seeded, count]);
  const liveRows = React.useMemo(() => designatedFor(a, 6), [a]);

  return (
    <div style={{ display: "grid", gap: 0 }}>
      <Sec title="Are jobs designated to you at all?"
        note="Off means nothing arrives and you find work yourself. Nothing here is visible to anybody else.">
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <Btn tone={a.on ? "solid" : "ghost"} size="sm" onClick={() => set({ on: true })}>On</Btn>
          <Btn tone={!a.on ? "solid" : "ghost"} size="sm" onClick={() => set({ on: false })}>Off</Btn>
          <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
            {a.on
              ? <>Your declaration currently catches <span className="fig" style={{ fontWeight: 700 }}>{liveCount}</span> open {liveCount === 1 ? "job" : "jobs"} across the market.</>
              : "Nothing is being matched to you."}
          </span>
        </div>
      </Sec>

      <Sec title="Fields you will work in" note="A job outside these never reaches you. Leave them all on to hear about everything.">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {domains.map((d) => (
            <Chip key={d} onClick={() => toggle("domains", d)} active={a.domains.includes(d)} hue={DOMAIN_HUE[d]}>
              {DOMAIN_LABEL[d] ?? d}
            </Chip>
          ))}
        </div>
      </Sec>

      <Sec title="What you will be paid in" note="An instrument you will not take is a refusal, not a preference. Say it once here.">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {assets.map((k) => (
            <Chip key={k} onClick={() => toggle("assets", k)} active={a.assets.includes(k)}>{ASSET_LABEL[k]}</Chip>
          ))}
        </div>
      </Sec>

      <Sec title="When you need the money"
        note="A person who cannot carry a job unpaid for three months says so here rather than declining twenty of them one at a time.">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {(["on-signing", "on-delivery", "on-confirmation", "on-schedule"] as PaymentTiming[]).map((t) => (
            <Chip key={t} onClick={() => toggle("timings", t)} active={a.timings.includes(t)}>{TIMING_LABEL[t]}</Chip>
          ))}
        </div>
      </Sec>

      <Sec title="Size and window" note="Below the floor is not worth your week; above the ceiling is not yours to carry alone.">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px,1fr))", gap: 18 }}>
          <Field label="Smallest job" v={gbp(a.minGbp)}>
            <input type="range" min={0} max={40_000} step={500} value={a.minGbp} aria-label="Smallest job"
              onChange={(e) => set({ minGbp: Number(e.target.value) })} style={{ width: "100%", accentColor: "var(--color-brand)" }} />
          </Field>
          <Field label="Largest job" v={a.maxGbp >= 400_000 ? "no ceiling" : gbp(a.maxGbp)}>
            <input type="range" min={5_000} max={400_000} step={5_000} value={Math.min(a.maxGbp, 400_000)} aria-label="Largest job"
              onChange={(e) => set({ maxGbp: Number(e.target.value) })} style={{ width: "100%", accentColor: "var(--color-brand)" }} />
          </Field>
          <Field label="Longest delivery window" v={`${a.maxDays} days`}>
            <input type="range" min={7} max={180} step={1} value={a.maxDays} aria-label="Longest delivery window"
              onChange={(e) => set({ maxDays: Number(e.target.value) })} style={{ width: "100%", accentColor: "var(--color-brand)" }} />
          </Field>
        </div>
      </Sec>

      <Sec title="Work inside somebody else's project"
        note="A brick in a block comes with an order attached: other people are waiting on you, and you may be waiting on them.">
        <div style={{ display: "grid", gap: 10 }}>
          <Toggle on={a.takesBlockWork} set={(v) => set({ takesBlockWork: v })}
            label="Take jobs that sit inside a block"
            off="Only jobs that stand alone reach you." />
          <Toggle on={a.takesBlocked} set={(v) => set({ takesBlocked: v })}
            label="Take jobs that are still waiting on another"
            off="A job you could not start today never reaches you." />
        </div>
      </Sec>

      <Sec title="Your own line" note="Shown to anybody designating work to you, above the job. Your words, not the record's.">
        <textarea value={a.note} onChange={(e) => set({ note: e.target.value })} rows={2}
          aria-label="Your own line"
          placeholder="e.g. Invariant work only, and I want the spec before I quote."
          style={{
            width: "100%", resize: "vertical", minHeight: 62, padding: "11px 13px", border: 0,
            borderRadius: "var(--r-sm)", background: "var(--color-sunk)", fontSize: 14,
            lineHeight: 1.5, color: "var(--color-ink)", fontFamily: "inherit",
          }} />
      </Sec>

      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", padding: "22px 0 4px" }}>
        <Btn tone="brand" onClick={save}>Save what you accept</Btn>
        <Btn onClick={() => { const d = defaultAcceptance(seeded.handle); setA(d); setSaved(false); }}>
          Back to what your record says
        </Btn>
        {/* ⛔ ROUND THREE B12 · SECONDARY INK AS A TRANSPARENCY. `opacity: 0.62`
            over `--color-ink-3` measured 2.49:1. SYSTEM-9 §②: secondary ink is
            an OPAQUE blend of the ground with its own ink, never a transparent
            copy — a washed-out string cannot be contrast-checked, and opacity
            on ink IS a contrast change. The state change is carried by the
            colour and the weight, which are already doing it. */}
        <motion.span
          initial={false}
          transition={{ duration: 0.2 }}
          style={{ fontSize: 12.5, color: saved ? "var(--color-verified-deep)" : "var(--color-ink-3)", fontWeight: saved ? 650 : 400 }}>
          {saved ? "Saved. Matching reads it from now on." : "Kept in this browser only. It never reaches the record."}
        </motion.span>
      </div>

      {/* ⛔ B5 · AND THE ROWS MOVED INSIDE THE FORM, because a panel that names
          what your declaration catches has to be reading the declaration. It
          rendered six Token jobs under a form that had just refused Token, and
          six jobs under the sentence "Nothing is being matched to you." A
          server component cannot re-read a client's clause, so the panel lives
          where the clause does. */}
      <div style={{ display: "grid", gap: 14, paddingTop: 22 }}>
        <H level={3} sub="What your declaration catches right now, highest number of clauses met first. It follows every change above.">
          Designated to you
        </H>
        {!a.on ? (
          <Empty title="Nothing is being matched to you">
            Designation is off, so no job reaches you and this stays empty. You can still find work yourself.
          </Empty>
        ) : liveRows.length === 0 ? (
          <Empty title="Nothing matches yet">Widen a field or a size and this fills.</Empty>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {liveRows.map(({ brick, met }) => (
              <div key={brick.code} style={{ display: "grid", gap: 6 }}>
                <BrickRow b={brick} />
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", paddingLeft: 16 }}>
                  {met.slice(0, 4).map((m) => (
                    <span key={m} style={{
                      display: "inline-flex", alignItems: "center", gap: 5, height: 22, padding: "0 8px",
                      borderRadius: "var(--r-pill)", background: "var(--color-verified-room)",
                      color: "var(--color-verified-deep)", fontSize: 11, fontWeight: 650,
                    }}><span aria-hidden>✓</span>{m}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const DOMAIN_LABEL: Record<string, string> = {
  PR: "Protocol", SC: "Security", FE: "Front End", LE: "Legal", TK: "Token", GR: "Growth",
  RS: "Research", DS: "Design", IN: "Infrastructure", CP: "Capital", IT: "Introductions", CM: "Commercial",
};

function Sec({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section style={{ display: "grid", gap: 14, padding: "24px 0", borderTop: "1px solid var(--color-line)" }}>
      <div style={{ display: "grid", gap: 5 }}>
        <span style={{ fontSize: 16, fontWeight: 650, letterSpacing: "-0.02em" }}>{title}</span>
        <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.45, maxWidth: "72ch" }}>{note}</span>
      </div>
      {children}
    </section>
  );
}

function Field({ label, v, children }: { label: string; v: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gap: 7 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
        <Label>{label}</Label>
        <span className="fig" style={{ fontSize: 13.5, fontWeight: 650 }}>{v}</span>
      </div>
      {children}
    </div>
  );
}

function Toggle({ on, set, label, off }: { on: boolean; set: (v: boolean) => void; label: string; off: string }) {
  return (
    <button type="button" onClick={() => set(!on)} style={{
      display: "grid", gridTemplateColumns: "22px minmax(0,1fr)", gap: 12, alignItems: "start",
      textAlign: "left", background: "transparent", border: 0, padding: "6px 0", cursor: "pointer", width: "100%",
    }}>
      <span aria-hidden style={{
        width: 20, height: 20, borderRadius: "var(--r-xs)", marginTop: 1,
        background: on ? "var(--color-ink)" : "var(--color-sunk)",
        display: "grid", placeItems: "center", color: "var(--color-paper)", fontSize: 12, fontWeight: 700,
      }}>{on ? "✓" : ""}</span>
      <span style={{ display: "grid", gap: 2 }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>{label}</span>
        {!on && <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>{off}</span>}
      </span>
    </button>
  );
}
