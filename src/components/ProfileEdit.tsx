"use client";
import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Label, Panel, Chip } from "./prim";
import { DOMAIN_HUE } from "@/lib/palette";
import { DOMAINS } from "@/lib/taxonomy";
import { CAPITAL_BAND_LABEL, type Member, type DomainId } from "@/lib/types";
import { CAPITAL_OPTIONS, SEEN_BY, REACHED_BY, fromConsent } from "@/lib/answers";
import { refusalOf, type Refusal } from "@/lib/refusal";
import { Refused } from "@/components/Refused";

/* ─── ROUND 22 · E4 · THE ANSWER SHEET IS THE EDITOR ────────────────────────

   ⛔ **EVERY REFERENCE IN THE SET SENDS YOU SOMEWHERE ELSE TO CHANGE THIS.**
   *refero screens: Netflix `d146bb41` and Kickstarter `c7341752` are a separate
   `/settings/profile`; HBO Max `b9b45bd2` is a "Manage Profile" page; Medium
   `cbdd8b5b` is a settings tab.* **Pantara's record already draws every answer
   as a labelled row — so the row becomes the control, and there is no second
   screen that can disagree with the first.**

   ⚑ **TWO THINGS ARE TAKEN AS THEY STAND.** *Fingerprint `911db660` —
   "stacked form cards, **save each section independently**" — which is exactly
   this API's shape: one field per request, named. And Rox `c64d43f5` — a list
   of labelled profile fields whose values are edit inputs in place.*

   ⛔ **THE SUBJECT IS NEVER SENT.** `/api/profile` reads it from the session;
   this file has no way to name whose profile it is editing, which is the
   authorisation model rather than a convention about how it is called.

   MOTION SOURCE · motion://examples/react/animate-presence-modes (MotionScore
   S) — `mode="wait"` swaps one child for another and waits for the exit, which
   is a row's state moving through idle → saving → saved.                   */

type Saved = "idle" | "saving" | "saved" | "refused";

function useSave() {
  const [state, setState] = React.useState<Record<string, Saved>>({});
  const [why, setWhy] = React.useState<Record<string, Refusal>>({});
  const save = React.useCallback(async (field: string, value: unknown) => {
    setState((s) => ({ ...s, [field]: "saving" }));
    const r = await fetch("/api/profile", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ field, value }),
    }).catch(() => null);
    const got = r && r.ok ? await r.json().catch(() => null) : null;
    if (!got || got.field !== field) {
      const said = await refusalOf(r, "the record could not be reached — nothing changed");
      setWhy((w) => ({ ...w, [field]: said }));
      setState((s) => ({ ...s, [field]: "refused" }));
      return false;
    }
    setState((s) => ({ ...s, [field]: "saved" }));
    return true;
  }, []);
  return { state, why, save };
}

function Row({ k, field, state, why, children }: {
  k: string; field: string; state: Saved | undefined; why?: Refusal; children: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <div className="prow">
      <span>{k}</span>
      <span style={{ display: "grid", gap: 5, minWidth: 0 }}>
        {children}
        <AnimatePresence mode="wait" initial={false}>
          {state && state !== "idle" && (
            <motion.span key={state}
              initial={reduced ? false : { opacity: 0, y: -2 }} animate={{ opacity: 1, y: 0 }}
              exit={reduced ? {} : { opacity: 0, y: 2 }} transition={{ duration: 0.16 }}
              style={{
                fontSize: 11.5,
                color: state === "refused" ? "var(--color-ink)" : "var(--color-ink-3)",
              }}>
              {/* ⛔ THE CONFIRMATION NAMES THE ROW, WHICH IS THIS PRODUCT'S OWN
                  GRAMMAR FOR AN ACT — `Composer` has named the rows it wrote
                  since round three. */}
              {state === "saving" ? "Writing…"
                : state === "saved" ? `Written · members.${field}`
                /* ⛔ ROUND 30 · M3 · AND THE REFUSAL CARRIES ITS WAY ON. *Every
                   field on this page refuses with the unproven-address sentence
                   until the code is entered — eight rows, and not one of them
                   named the screen that fixes it.* */
                : <Refused of={why ?? null} />}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </div>
  );
}

const input: React.CSSProperties = {
  width: "100%", minHeight: 34, padding: "6px 10px", fontSize: 13,
  border: "1px solid var(--color-line)", background: "var(--color-surface)", color: "var(--color-ink)",
};

export function ProfileEdit({ m }: { m: Member }) {
  const { state, why, save } = useSave();
  const seen = fromConsent(m.consent);
  const [picked, setPicked] = React.useState<DomainId[]>(m.domains);

  const text = (field: string, initial: string, placeholder: string) => (
    <input defaultValue={initial} placeholder={placeholder} style={input}
      aria-label={field}
      onBlur={(e) => { if (e.target.value.trim() !== initial.trim()) void save(field, e.target.value); }} />
  );
  const choose = (field: string, opts: readonly string[], initial: string) => (
    <select defaultValue={initial} style={input} aria-label={field}
      onChange={(e) => void save(field, e.target.value)}>
      {opts.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );

  return (
    <Panel pad={false}>
      <div style={{ padding: "16px 18px 6px", display: "grid", gap: 5 }}>
        <Label>Yours to change</Label>
        {/* ⛔ WHAT IT WILL TAKE, BEFORE THE PRESS — round fifteen's rule. Each
            row writes ONE column and says which, and nothing here can reach a
            fact somebody else confirmed. */}
        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
          Each row saves on its own and says which column it wrote. Verification, credentials and your tier are
          not here: they are the platform's own, and a record you could write yourself would be worth nothing.
        </span>
      </div>
      <div style={{ display: "grid", paddingBottom: 8 }}>
        <Row k="The name you go by" field="name" state={state.name} why={why.name}>
          {text("name", m.name.startsWith("@") ? "" : m.name, `@${m.handle}`)}
        </Row>
        <Row k="One line about you" field="bio" state={state.bio} why={why.bio}>
          {text("bio", m.bio, "What you do, in one line.")}
        </Row>
        <Row k="Where you are" field="location" state={state.location} why={why.location}>
          {text("location", m.location, "London")}
        </Row>
        <Row k="The law you sit under" field="jurisdiction" state={state.jurisdiction} why={why.jurisdiction}>
          {text("jurisdiction", m.jurisdiction, "England and Wales")}
        </Row>
        <Row k="Person or company" field="kind" state={state.kind} why={why.kind}>
          {choose("kind", ["person", "organisation"], m.kind)}
        </Row>
        <Row k="The capital behind you" field="capital" state={state.capital} why={why.capital}>
          {choose("capital", CAPITAL_OPTIONS, CAPITAL_BAND_LABEL[m.capital])}
        </Row>
        <Row k="The fields you work in" field="domains" state={state.domains} why={why.domains}>
          <span style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
            {DOMAINS.map((d) => (
              <Chip key={d.id} hue={picked.includes(d.id) ? undefined : DOMAIN_HUE[d.id]}
                active={picked.includes(d.id)}
                onClick={() => {
                  const next = picked.includes(d.id) ? picked.filter((x) => x !== d.id) : [...picked, d.id];
                  setPicked(next);
                  void save("domains", next);
                }}>
                {d.name}
              </Chip>
            ))}
          </span>
        </Row>
        {/* ⛔ THE THREE THE DOOR ASKED, CHANGEABLE HERE — and they are the three
            that decide who reads this page at all. */}
        <Row k="Who sees your record" field="consent" state={state.consent} why={why.consent}>
          <select defaultValue={seen.record} style={input} aria-label="record visibility"
            onChange={(e) => void save("consent", { ...seen, record: e.target.value })}>
            {SEEN_BY.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Row>
        <Row k="Who sees your card" field="consent" state={undefined}>
          <select defaultValue={seen.card} style={input} aria-label="card visibility"
            onChange={(e) => void save("consent", { ...seen, card: e.target.value })}>
            {SEEN_BY.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Row>
        <Row k="Who may contact you" field="consent" state={undefined}>
          <select defaultValue={seen.contact} style={input} aria-label="contactable"
            onChange={(e) => void save("consent", { ...seen, contact: e.target.value })}>
            {REACHED_BY.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Row>
        {/* ── ⛔ ROUND 37 · N3 · THE FOURTH, AND IT WAS A CONSTANT ────────────
            *`shownInNetwork` was hardcoded `false` in `toConsent` and written
            nowhere in the product, while THREE files read it to decide whether
            a member is drawn — and `asked.ts` already listed it as a question
            nobody has been asked.* **So a member could never be counted in any
            population that describes the people here, because they could never
            say yes.**
            ⛒ **AND THE ANSWER IS STILL NO UNTIL THEY SAY OTHERWISE.** *Silence
            is refusal in this record and stays refusal; what changed is that a
            member can break the silence.* ⚑ *It reads as a question about being
            counted rather than about a graph, because "the network" is a word
            for a screen and this is a decision about being seen at all.* */}
        <Row k="Counted among the people here" field="consent" state={undefined}>
          <select defaultValue={seen.shown ? "Yes" : "No"} style={input} aria-label="counted in the network"
            onChange={(e) => void save("consent", { ...seen, shown: e.target.value === "Yes" })}>
            {["No", "Yes"].map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          {/* ⛔ AND IT SAYS WHAT SAYING YES ACTUALLY DOES. *A consent control
              that does not name its consequence is a switch, not a decision —
              `ROUND-15`'s Netflix half: the consequence is the label.* */}
          <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
            Only where you have done something — posted work, taken it, or joined a room.
          </span>
        </Row>
      </div>
    </Panel>
  );
}
