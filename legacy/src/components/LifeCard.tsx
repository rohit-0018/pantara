"use client";
import { ActBtn } from "./ActBtn";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Label, H, Panel, Chip, Btn, Refusal, Seal, MemberName } from "./prim";
import { Avatar } from "./Picture";
import { SpringNum } from "./draw";
import { SURFACE_HUE } from "@/lib/palette";

/* MOTION SOURCE · the disclosure collapse.
   An element mounts and unmounts under AnimatePresence, animating height and
   opacity in and out: Motion's exit-animation pattern, motion://examples/react/exit-animation (MotionScore S),
   with `initial`/`animate`/`exit` set as that example sets them. AT REST the
   closed state renders nothing and the open state renders its full height in
   the served markup; the animation is the transition between them and under
   `prefers-reduced-motion` it collapses to an instant swap. */

/* The personal card. Every field carries the declared mark, and every field
   carries its own visibility — private, one room, mutuals, or open. */

const LEVELS = ["private", "society", "mutuals", "open"] as const;
const LEVEL_LABEL: Record<string, string> = {
  private: "Only me", society: "One room", mutuals: "People we both know", open: "Anyone",
};

const BANDS = [
  { max: 4, label: "Under 5" }, { max: 9, label: "5 to 9" },
  { max: 19, label: "10 to 19" }, { max: 49, label: "20 to 49" }, { max: Infinity, label: "50 or more" },
];

export function LifeCard({
  handle, isMe, personal, consent, workedWith, workedWithTotal, mutualNames, mutualCount, clearing,
}: {
  handle: string; isMe: boolean;
  personal: {
    /* ⛔ NULL IS NOT "EMPTY", IT IS "WITHHELD, AND IT NEVER LEFT THE SERVER".
       The redaction is in `life/[handle]/page.tsx`, because a gate that runs
       after the prop has crossed into a client component is not a gate — the
       value is in the Flight payload either way. */
    hobbies: string[] | null; interests: string[] | null; causes: string[] | null;
    nationality: string | null; age: number | null; industry: string | null;
    fieldVisibility: Record<string, string>;
    bars: { minRungs: number; minStanding: number; capital: string[]; entityKind: string[] | null; domains: string[] };
  };
  consent: { introduce: string; price: { kind: string; value: number }; tag: boolean; name: boolean; reference: boolean; contact: string };
  workedWith: { handle: string; name: string }[];
  /* §AA4 · the count and the names were two different sets: the figure was
     mutuals-with-you and the names were that person's own counterparties, so the
     card read 0 and then listed ten. */
  mutualNames?: { handle: string; name: string }[];
  workedWithTotal?: number;
  mutualCount: number; clearing: number;
}) {
  const hue = SURFACE_HUE.life;
  const [vis, setVis] = React.useState(personal.fieldVisibility);
  const [showMutuals, setShowMutuals] = React.useState(false);
  const reduced = useReducedMotion();

  const FIELDS: { key: string; label: string; value: React.ReactNode }[] = [
    { key: "hobbies", label: "Hobbies", value: personal.hobbies?.join(" · ") ?? null },
    { key: "interests", label: "Interests", value: personal.interests?.join(" · ") ?? null },
    { key: "causes", label: "Causes", value: personal.causes ? (personal.causes.length ? personal.causes.join(" · ") : "None declared") : null },
    { key: "nationality", label: "Nationality", value: personal.nationality },
    { key: "age", label: "Age", value: personal.age === null ? null : String(personal.age) },
    { key: "industry", label: "Industry", value: personal.industry },
    { key: "workedWith", label: "People worked with", value: `${workedWithTotal ?? workedWith.length} — derived from confirmed jobs, not typed` },
  ];

  const band = BANDS.find((b) => clearing <= b.max)!.label;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.35fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="life-grid">
      <div style={{ display: "grid", gap: 20, minWidth: 0 }}>
        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} >
            What this member says about themselves
          </H>
          <div style={{ display: "grid", gap: 10 }}>
            {FIELDS.map((f) => {
              const derived = f.key === "workedWith";
              const level = (vis[f.key] ?? "private") as typeof LEVELS[number];
              /* ⛔ THE READ IS THE GATE. `derived` rows come from the record
                 rather than from a typed field and carry no per-field setting;
                 everything else is tested against who is looking.
                 `mutualCount` is the viewer's own shared-counterparty count
                 with this member, which is exactly what "people we both know"
                 means. A room-scoped field is readable only by its owner here —
                 this surface does not know which room, and guessing would be
                 the same fault in a different place. */
              /* ⛔ THE SERVER HAS ALREADY DECIDED. A withheld field arrives as
                 `null` and never left the machine; this test now only agrees
                 with it, so the two can never disagree the way they did when
                 the value was here and the gate was here too. */
              const readable = derived || f.value !== null;
              return (
                <div key={f.key} style={{
                  display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 16, alignItems: "center",
                  padding: "15px 18px", borderRadius: "var(--r-sm)", background: "var(--color-surface)",
                }} className="life-row">
                  <div style={{ display: "grid", gap: 4, minWidth: 0 }}>
                    <span style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap" }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-ink-3)" }}>{f.label}</span>
                      {derived
                        ? <Chip hue={{ solid: "var(--color-verified)", room: "var(--color-verified-room)", deep: "var(--color-verified)" }}>derived from the record</Chip>
                        : <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "2px 9px", borderRadius: "var(--r-pill)", background: hue.room, color: hue.deep, fontSize: 11.5, fontWeight: 650 }}>
                            <span style={{ width: 3, height: 10, borderRadius: 2, background: hue.solid }} />declared
                          </span>}
                    </span>
                    {/* ⛔ ROUND NINE · THE TAB RENDERED ITS OWN OPPOSITE.
                        The value printed unconditionally and the restriction
                        printed as a LABEL beside it, so `curl /life/finn`
                        served "Nationality | Estonian | One room" and
                        "Age | 45 | People we both know" to anybody. Per-field
                        visibility is the central claim of this surface and it
                        was decorative.

                        It is a condition on the READ now, and the read happens
                        before the markup exists: a field the viewer does not
                        clear is never serialised. The label stays, because
                        this product says what it is withholding and from whom
                        — a refusal names itself. */}
                    {readable ? (
                      <span style={{ fontSize: 15, lineHeight: 1.45 }}>{f.value}</span>
                    ) : (
                      <span style={{ fontSize: 15, lineHeight: 1.45, color: "var(--color-ink-3)" }}>
                        Not readable by you —{" "}
                        <span style={{ fontWeight: 600 }}>
                          {level === "private" ? "they keep this to themselves"
                            : level === "society" ? "it is open inside one room"
                            : "it is open to people you both know"}
                        </span>
                      </span>
                    )}
                  </div>
                  {isMe ? (
                    <select value={vis[f.key] ?? "private"} onChange={(e) => setVis((v) => ({ ...v, [f.key]: e.target.value }))}
                      aria-label={`Who can see ${f.label}`}
                      style={{ height: 34, padding: "0 12px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)", fontSize: 13, fontWeight: 600 }}>
                      {LEVELS.map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}
                    </select>
                  ) : (
                    <Chip>{LEVEL_LABEL[vis[f.key] ?? "private"]}</Chip>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} >
            The bar
          </H>
          <Panel>
            <div style={{ display: "grid", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 14 }}>
                <Bar l="Jobs confirmed" v={personal.bars.minRungs} />
                {/* ⛔ ROUND 28 · L4 · IT SAYS WHICH NUMBER IT IS. *This bar is compared
                    against the trust score now, and "Standing" named a different
                    figure on a different scale.* */}
                <Bar l="Trust score" v={personal.bars.minStanding} />
                <div style={{ display: "grid", gap: 4 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--color-ink-3)" }}>Entity</span>
                  <span style={{ fontSize: 15, fontWeight: 650 }}>{personal.bars.entityKind ? personal.bars.entityKind.join(" or ") : "Either"}</span>
                </div>
              </div>
              {personal.bars.domains.length > 0 && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>Fields</span>
                  {personal.bars.domains.map((d) => <Chip key={d}>{d}</Chip>)}
                </div>
              )}
              <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", padding: 16, borderRadius: "var(--r-sm)", background: hue.room }}>
                <span style={{ display: "grid", gap: 2 }}>
                  <span className="display" style={{ fontSize: 24, color: hue.deep }}>{band}</span>
                  <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>members clear this bar</span>
                </span>
                <span style={{ fontSize: 13, color: "var(--room-ink-2)", maxWidth: "40ch", lineHeight: 1.45 }}>
                  A band, not a figure. Rate limited.
                </span>
              </div>
            </div>
          </Panel>
        </section>

        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} >Consent</H>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 12 }}>
            <Toggle l="May be introduced" on={consent.introduce !== "nobody"} note={consent.introduce === "anyone" ? "by anyone" : consent.introduce === "mutuals" ? "by people we both know" : "by nobody"} />
            <Toggle l="May be tagged into work" on={consent.tag} />
            <Toggle l="May be named on a venture" on={consent.name} />
            <Toggle l="May be listed as a reference" on={consent.reference} />
          </div>
          <Panel hue={hue}>
            <div style={{ display: "grid", gap: 8 }}>
              <Label tone={hue.deep}>What an introduction costs</Label>
              <span style={{ fontSize: 17.5, fontWeight: 700 }}>
                {consent.price.kind === "share" ? `${consent.price.value}% of the resulting job`
                  : consent.price.kind === "flat" ? `£${consent.price.value.toLocaleString("en-GB")} flat`
                  : consent.price.kind === "equity" ? `${consent.price.value}% equity`
                  : "Nothing"}
              </span>
              <span style={{ fontSize: 13, lineHeight: 1.45 }}>
                Set by the person being introduced. It attaches to the introduction, not its outcome.
              </span>
            </div>
          </Panel>
        </section>
      </div>

      <aside style={{ display: "grid", gap: 16, alignContent: "start" }}>
        <Panel>
          <div style={{ display: "grid", gap: 12 }}>
            <Label>{isMe ? "People you have worked with" : "Mutuals — the trust path"}</Label>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              {/* ⛔ SOLID FILLS, DEEP WRITES. Peach solid as a 34px figure on
                  white is 2.22:1, under the 3:1 floor large text gets. */}
              <SpringNum value={isMe ? (workedWithTotal ?? workedWith.length) : mutualCount} size={32} weight={800} display tone={hue.deep} />
              <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
                {isMe ? "hold confirmed work with you" : "people hold confirmed work on both walls"}
              </span>
            </div>
            <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
              Read from the graph of confirmed jobs, not from a contacts list.
            </span>
            {(isMe ? workedWith.length : (mutualNames ?? []).length) > 0 && (
              <Btn size="sm" onClick={() => setShowMutuals((x) => !x)}>{showMutuals ? "Hide the names" : "Show the names"}</Btn>
            )}
            <AnimatePresence initial={false}>
              {showMutuals && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }} style={{ overflow: "hidden" }}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 6 }}>
                    {(isMe ? workedWith : (mutualNames ?? [])).slice(0, 10).map((w) => (
                      <Link key={w.handle} href={`/record/${w.handle}`}>
                        <span style={{ display: "inline-flex", gap: 7, alignItems: "center", padding: "6px 12px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)", fontSize: 13 }}>
                          <Avatar handle={w.handle} size={18} />{w.name.split(" ")[0]}
                        </span>
                      </Link>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Panel>

        <Panel>
          <div style={{ display: "grid", gap: 10 }}>
            <Label>The reason line</Label>
            <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
              It travels with the fact wherever the fact is shown.
            </span>
            <div style={{ padding: "13px 15px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)", fontSize: 13, lineHeight: 1.5, fontStyle: "italic" }}>
              “I took this one because the criteria were the clearest I had read that year.”
            </div>
          </div>
        </Panel>

        <Panel>
          <div style={{ display: "grid", gap: 10 }}>
            <Label>Closing this card</Label>
            <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
              Removes everything declared, touches nothing derived.
            </span>
            {isMe && <ActBtn label="Close the personal card" records="your settings — the card stops being readable by anyone" tone="danger" kind="decides" ask="Everything you declared here is removed. Nothing derived from the record is touched, and your work stays exactly where it is." done="Closed — nothing derived was touched" />}
          </div>
        </Panel>
      </aside>
      <style>{`
        @media (max-width: 1000px) { .life-grid { grid-template-columns: minmax(0,1fr) !important; } }
        @media (max-width: 520px) { .life-row { grid-template-columns: minmax(0,1fr) !important; } }
      `}</style>
    </div>
  );
}

function Bar({ l, v }: { l: string; v: number }) {
  return (
    <div style={{ display: "grid", gap: 4 }}>
      <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--color-ink-3)" }}>{l}</span>
      <SpringNum value={v} size={24} weight={800} display />
    </div>
  );
}

function Toggle({ l, on, note }: { l: string; on: boolean; note?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: "14px 16px", borderRadius: "var(--r-sm)", background: "var(--color-surface)" }}>
      <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>{l}</span>
        {note && <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{note}</span>}
      </span>
      <span style={{
        width: 40, height: 23, borderRadius: "var(--r-pill)", padding: 3, flex: "0 0 auto",
        background: on ? "var(--color-verified)" : "var(--color-sunk)",
        display: "flex", justifyContent: on ? "flex-end" : "flex-start",
      }}>
        <span style={{ width: 17, height: 17, borderRadius: "var(--r-xs)", background: "#fff" }} />
      </span>
    </div>
  );
}
