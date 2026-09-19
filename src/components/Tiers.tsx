"use client";
import * as React from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { AnimateNumber, ScrambleText } from "motion-plus/react";
import { Icon, type IconName } from "./icons";
import { SwitchTier } from "./Switch";
import { BorderBeam } from "./BorderBeam";
import type { PaidTier } from "@/lib/pricing";

/* PREMIUM — one instrument, not three posters.

   ⛔ ROUND NINE. What was here drew, under every limit row of every card:

       animate={{ scaleX: v === "no cap" ? 1 : 0.18 + t.heft * 0.78 }}

   `heft` is the TIER's index. So all eight rows of a card drew the same width:
   measured, `1` and `360` were both 66px, `6` and `2000` were both 209px. It
   looked like a bar chart, it read as a bar chart, and it carried no
   information except which card you were looking at — on the tab whose whole
   thesis is that the figures come from the record.

   COMPOSITION SOURCE · refero style 46156b44-5f16-42f5-8257-c921ba0385c5,
   Uniswap Cup: "compact score blocks, bracket lines, bold monospace numerals,
   engineered rather than ornamental", a single accent used only for active
   states, no gradients or shadows on the data. Taken: the ladder composition,
   the connectors, the density, the monospace figures. NOT taken: its 0px
   radius, its magenta, its Space Mono. Palette and type stay Pantara's.

   MECHANISM SOURCE · refero screen 77b0f9bd-eaba-417d-89a7-d1dcd4e35283,
   Mapbox pricing: one axis per capability, the tier thresholds marked ON the
   axis, and the reader's own position read off the same axis rather than off a
   card. That is what makes the comparison possible at all — three private bars
   in three cards cannot be compared, one shared axis can.

   Suno (9844e7bf) survives for exactly one thing: one vivid object is the
   brightest on the page. It is the recommended tier's beam, and "recommended"
   is COMPUTED — the cheapest tier that clears every cap you are actually
   against. Against nothing, no beam. This product does not have a
   "most popular".

   The tilt and the dim are gone. `rotate: (i - 1) * 0.7` is an editorial
   media-card trick and it put the three cards' rows 2.8px out of line with
   each other; `saturate(0.55)` desaturates a comparison, which is the one
   thing a comparison must not do. */

export type CapRow = {
  key: string;
  label: string;
  /** the number the axis reads. Infinity is drawn as an arrow, never a full bar. */
  value: number;
  /** the number a person reads */
  display: string;
  /** the card's shorter label — the ladder carries the full one */
  short?: string;
};

export type TierView = {
  id: string; name: string; price: string; per: string;
  /** pence-free monthly price as a NUMBER, 0 for the free tier — the digit roll needs a number, not "£48" */
  monthly: number;
  icon: IconName; accent: string; glow: string;
  caps: CapRow[];
  /* §AC2 · what OPENS at this tier, described — and the description moves */
  opens?: string[];
  /** what a move DOWN to this tier would take away */
  losing?: string[];
  current: boolean;
  /** the frame whose locked tile sent you here, if one did */
  came?: string;
  /* 0..1 — how far this tier sits along the range of what any tier allows */
  heft: number;
};

/* ⛔ A FULL BAR AND "NO CAP" ARE DIFFERENT FACTS AND MUST NOT LOOK IDENTICAL.
   Taken from refero screen 0316cb1c (Cohere spending limit), which draws an
   explicit Unlimited that is not a filled track. So the axis keeps a reserved
   lane at its right end for the terminal arrow, and nothing finite may enter
   it. */
const ARROW_LANE = 0.14;

function useScale(rows: { value: number }[]) {
  return React.useMemo(() => {
    const finite = rows.map((r) => r.value).filter((v) => Number.isFinite(v));
    const max = Math.max(1, ...finite);
    const anyInfinite = rows.some((r) => !Number.isFinite(r.value));
    const span = anyInfinite ? 1 - ARROW_LANE : 0.96;
    /* log so 1 · 6 · ∞ and 12 · 60 · ∞ both read on one rule */
    return (v: number) => (Math.log1p(Math.min(v, max)) / Math.log1p(max)) * span;
  }, [rows]);
}

/* ────────────────────────────────────────────────────────────────────────────
   THE CAPACITY LADDER — the signature object.

   One row per capacity, full width. Three notches: Standard, Operator, House.
   One ink-black marker: you.

   The claim it draws, which no card layout can: THE NOTCHES MOVE WHEN YOU PAY.
   THE MARKER NEVER DOES. Hovering a tier swells its notch on all eight axes at
   once and recedes the other two, so one pointer event answers "here is the
   wall I would be buying, on every capacity, measured against where I actually
   am". The marker cannot be made to move by hovering, by paying, or by
   anything else on this page — which is the sentence "money buys capacity, it
   cannot buy a better place in anything anybody sees", made into geometry.

   ⛔ Bounded, per SYSTEM-9 §④ rule 3: eight axes × three notches = 24 animated
   elements, fixed, independent of data volume. One `lit` state in the parent.
   No per-element pointer handler and no geometry read in one.
   MOTION SOURCE · the notch swell and recede is motion.theme `ui`
   (spring, stiffness 305 / damping 33 — `motion://ui/react/pricing-border-beam`
   ships the same table as `motion.theme.ts`), and the gap figure counts with
   Motion+ `AnimateNumber` (motion://docs/react/react-animate-number) on
   `lively`, the one token allowed to overshoot, because more room is good news.
   ──────────────────────────────────────────────────────────────────────────── */

const UI = { type: "spring", stiffness: 305, damping: 33 } as const;
const LIVELY = { type: "spring", stiffness: 622, damping: 17 } as const;

function CapacityLadder({
  tiers, mine, lit, setLit,
}: {
  tiers: TierView[];
  /** what you are running right now, per cap key. Absent where the record has no figure. */
  mine: Partial<Record<string, number>>;
  lit: string | null;
  setLit: (id: string | null) => void;
}) {
  const reduced = useReducedMotion();
  const rows = tiers[0]?.caps ?? [];
  const litTier = tiers.find((t) => t.id === lit) ?? null;

  return (
    <div style={{ display: "grid", gap: 2, borderRadius: "var(--r-card)", overflow: "hidden", background: "var(--color-surface)" }}>
      <div style={{
        display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(220px, 42%) 128px",
        gap: 16, alignItems: "center", padding: "12px 18px 10px", background: "var(--color-sunk)",
      }} className="lad-head">
        <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".13em", textTransform: "uppercase", color: "var(--color-ink-2)" }}>
          Capacity
        </span>
        <span style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          {tiers.map((t) => (
            <button key={t.id} type="button"
              onMouseEnter={() => setLit(t.id)} onMouseLeave={() => setLit(null)}
              onFocus={() => setLit(t.id)} onBlur={() => setLit(null)}
              onClick={() => { document.getElementById(`plan-${t.id}`)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" }); }}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 32, background: "transparent", cursor: "pointer" }}>
              <span aria-hidden style={{ width: 9, height: 9, borderRadius: "var(--r-pill)", background: t.accent }} />
              <span style={{ fontSize: 11.5, fontWeight: lit === t.id ? 750 : 600, color: lit === t.id ? "var(--color-ink)" : "var(--color-ink-2)" }}>
                {t.name}
              </span>
            </button>
          ))}
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 32 }}>
            <span aria-hidden style={{ width: 3, height: 14, borderRadius: "var(--r-pill)", background: "var(--color-ink)" }} />
            <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--color-ink-2)" }}>You, now</span>
          </span>
        </span>
        <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", textAlign: "right", minHeight: 18 }}>
          {litTier ? `on ${litTier.name}` : "hover a plan"}
        </span>
      </div>

      {rows.map((row, i) => (
        <Axis key={row.key}
          index={i}
          label={row.label}
          tiers={tiers}
          mine={mine[row.key]}
          lit={lit}
          reduced={!!reduced}
        />
      ))}

      <div style={{ padding: "10px 18px 13px", background: "var(--color-sunk)" }}>
        <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
          The notches move when you pay. The black tick does not — it is where your record put you, and
          nothing on this page can move it. Scale is logarithmic so one and two thousand read on the
          same rule; an arrow at the end is no cap, which is not the same fact as a full bar.
        </span>
      </div>
    </div>
  );
}

function Axis({
  index, label, tiers, mine, lit, reduced,
}: {
  index: number; label: string; tiers: TierView[];
  mine: number | undefined; lit: string | null; reduced: boolean;
}) {
  const rows = tiers.map((t) => t.caps[index]).filter(Boolean);
  const pos = useScale(rows);
  const litIndex = tiers.findIndex((t) => t.id === lit);
  const litRow = litIndex >= 0 ? rows[litIndex] : null;
  const gap = litRow && mine !== undefined && Number.isFinite(litRow.value) ? litRow.value - mine : null;

  return (
    <div className="lad-row" style={{
      display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(220px, 42%) 128px",
      gap: 16, alignItems: "center", padding: "9px 18px", borderTop: "1px solid var(--color-line-2)",
    }}>
      <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.35 }}>{label}</span>

      <span style={{ position: "relative", height: 26, display: "block" }}>
        {/* the rule — full width at rest, before anything animates */}
        <span aria-hidden style={{
          position: "absolute", left: 0, right: 0, top: 12, height: 2,
          borderRadius: "var(--r-pill)", background: "var(--color-line)",
        }} />
        {rows.map((r, k) => {
          const t = tiers[k];
          const infinite = !Number.isFinite(r.value);
          const on = lit === t.id;
          const off = lit !== null && !on;
          return infinite ? (
            <motion.span key={t.id} aria-hidden
              initial={false}
              animate={reduced ? {} : { opacity: off ? 0.3 : 1, scale: on ? 1.3 : 1 }}
              transition={UI}
              style={{
                position: "absolute", right: 0, top: 6, width: 0, height: 0,
                borderTop: "7px solid transparent", borderBottom: "7px solid transparent",
                borderLeft: `11px solid ${t.accent}`, transformOrigin: "right center",
              }} />
          ) : (
            <motion.span key={t.id} aria-hidden
              initial={false}
              animate={reduced ? {} : { opacity: off ? 0.3 : 1, scale: on ? 1.65 : 1 }}
              transition={UI}
              style={{
                position: "absolute", top: 7, width: 12, height: 12,
                left: `calc(${(pos(r.value) * 100).toFixed(2)}% - 6px)`,
                borderRadius: "var(--r-pill)", background: t.accent,
              }} />
          );
        })}
        {/* YOU. It does not move. That is the whole object. */}
        {mine !== undefined && (
          <span aria-label={`You: ${mine}`} title={`You: ${mine}`} style={{
            position: "absolute", top: 1, height: 24, width: 3, borderRadius: "var(--r-pill)",
            left: `calc(${(pos(mine) * 100).toFixed(2)}% - 1.5px)`, background: "var(--color-ink)",
          }} />
        )}
      </span>

      <span style={{ display: "flex", justifyContent: "flex-end", alignItems: "baseline", gap: 5, minHeight: 18 }}>
        {litRow ? (
          <>
            <span className="fig" data-figure={litRow.display} style={{ fontSize: 13, fontWeight: 700, letterSpacing: "-0.02em" }}>
              {litRow.display}
            </span>
            {gap !== null && gap !== 0 && (
              <span className="fig" style={{ fontSize: 11.5, fontWeight: 650, color: gap > 0 ? "var(--color-verified-deep)" : "var(--color-disputed-deep)" }}>
                <AnimateNumber format={{ signDisplay: "always" }} transition={reduced ? { duration: 0 } : LIVELY}>{gap}</AnimateNumber>
              </span>
            )}
          </>
        ) : (
          <span className="fig" style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
            {mine !== undefined ? `you: ${mine}` : "—"}
          </span>
        )}
      </span>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
   THE BEAM. Ported from Motion UI `pricing-border-beam`
   (motion://ui/react/pricing-border-beam), read in full through the Motion+
   MCP: the same conic gradient built from a tail angle, the same ring mask
   composited `exclude` so it traces the border and not the fill, the same
   `useInView` gate so it does not run off-screen, the same linear infinite lap.
   Ported off Tailwind onto this project's own tokens and inline style
   convention, per that section's own adaptation note.

   ⛔ It REPLACES `globals.css`'s hand-rolled `.tier-sheen`, whose provenance
   comment read "SOURCE: hand-rolled CSS @property rotation" — a description of
   a technique, which is not a source. And it is bound to a computed
   recommendation rather than to the most expensive tier.
   ──────────────────────────────────────────────────────────────────────────── */

/* ⛔ TWO MONTHS FREE, AND IT IS A DECISION NOBODY HAD TAKEN — recorded in
   INVENTED.md. Pay for the year and you pay ten months, so the per-month
   figure is the monthly one times 10/12, rounded to the pound. A saving
   stated as a percentage is a marketing number; two months is a fact a person
   can check against their own calendar. */
export const perMonthYearly = (monthly: number) => Math.round((monthly * 10) / 12);

/* MOTION SOURCE · motion://ui/react/pricing-tiers-morph — its segmented
   toggle, ported off shadcn tokens onto Pantara's pill radius and brand. The
   selected option's ground is ONE element shared between the two halves by
   `layoutId`, so it slides rather than cutting. */
function Period({ yearly, setYearly }: { yearly: boolean; setYearly: (v: boolean) => void }) {
  const reduced = useReducedMotion();
  const id = React.useId();
  return (
    <div role="group" aria-label="Billing period" style={{ display: "inline-flex", width: "fit-content", alignItems: "center", gap: 2, padding: 3, borderRadius: "var(--r-pill)", background: "var(--color-sunk)" }}>
      {([["Monthly", false], ["Yearly", true]] as const).map(([label, v]) => {
        const on = yearly === v;
        return (
          <button key={label} type="button" aria-pressed={on} onClick={() => setYearly(v)}
            style={{
              position: "relative", border: 0, background: "none", cursor: "pointer",
              padding: "7px 16px", borderRadius: "var(--r-pill)", fontSize: 13, fontWeight: 650,
              color: on ? "var(--color-oink)" : "var(--color-ink-2)",
            }}>
            {on && (
              <motion.span layoutId={`period-${id}`} aria-hidden
                style={{ position: "absolute", inset: 0, borderRadius: "var(--r-pill)", background: "var(--color-ink)" }}
                transition={reduced ? { duration: 0 } : UI} />
            )}
            <span style={{ position: "relative" }}>{label}</span>
          </button>
        );
      })}
      <span style={{ padding: "0 12px 0 8px", fontSize: 11.5, color: "var(--color-ink-3)" }}>Two months free</span>
    </div>
  );
}

export function Tiers({
  tiers, mine, recommended,
}: {
  tiers: TierView[];
  mine: Partial<Record<string, number>>;
  /** the cheapest tier that clears every cap you are against. null when you are against none. */
  recommended: string | null;
}) {
  const reduced = useReducedMotion();
  const [lit, setLit] = React.useState<string | null>(null);
  /* ⛔ ROUND 14 · S2 · THE ONE CONTROL A PRICING PAGE HAS AND THIS ONE DID NOT.
     `npm run measure` read `aliveOnClick 1` on /premium — the whole tab had
     nothing a pointer could change. Every product that charges monthly offers
     the year up front, and a person looking at £320 a month reaches for it.
     Monthly is the default, so the doorway's three price tiles and this table
     still agree before anybody touches anything. */
  const [yearly, setYearly] = React.useState(false);
  const current = tiers.find((t) => t.current);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <CapacityLadder tiers={tiers} mine={mine} lit={lit} setLit={setLit} />

      <Period yearly={yearly} setYearly={setYearly} />

      <div className="tiers" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(286px, 1fr))", gap: 18, alignItems: "stretch" }}>
        {tiers.map((t) => {
          const beam = recommended === t.id;
          return (
            <div
              key={t.id}
              id={`plan-${t.id}`}
              onMouseEnter={() => setLit(t.id)}
              onMouseLeave={() => setLit(null)}
              style={{ scrollMarginTop: 76, position: "relative", borderRadius: "var(--r-room)", minWidth: 0, isolation: "isolate" }}
            >
              <motion.div
                initial={false}
                animate={reduced ? {} : { y: lit === t.id ? -6 : 0 }}
                transition={UI}
                style={{
                  position: "relative", zIndex: 1, borderRadius: "var(--r-room)",
                  background: "var(--color-brand-deep)", color: "var(--color-oink)",
                  /* ⛔ flex, not `grid` + `alignContent: start`. The three cards
                     are different heights — House's rows carry longer values —
                     so with rows packed at the top the three purchase buttons
                     landed at three different y's. The CTA takes `margin-top:
                     auto` and they line up. */
                  padding: 26, display: "flex", flexDirection: "column", gap: 20, height: "100%",
                  overflow: "hidden",
                }}>
                {/* Suno's haze, kept: one soft glow bleeding up behind the card head */}
                <span aria-hidden style={{
                  position: "absolute", left: "-20%", top: "-40%", width: "140%", height: "78%",
                  background: `radial-gradient(60% 60% at 50% 60%, ${t.glow} 0%, transparent 72%)`,
                  opacity: 0.1 + t.heft * 0.34, pointerEvents: "none",
                }} />

                <div style={{ position: "relative", display: "grid", gap: 14 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "space-between" }}>
                    <span style={{
                      width: 40, height: 40, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center",
                      background: t.accent, color: "#fff",
                    }}><Icon name={t.icon} size={21} /></span>
                    {beam && (
                      <span style={{
                        padding: "6px 12px", borderRadius: "var(--r-pill)", fontSize: 11.5, fontWeight: 650,
                        background: "var(--color-oink)", color: "var(--color-brand-deep)", textAlign: "right", lineHeight: 1.3,
                      }}>Clears every cap you are against</span>
                    )}
                  </span>
                  <div style={{ display: "grid", gap: 5 }}>
                    {/* ⛔ ROUND NINE · `color: t.accent` put House's iris #6d4bff on
                        brand-deep at 3.67:1 — the tier that costs £320 was the one
                        you could not read. The name takes the tier's accent as a
                        RULE beside it and the dark-ground ink for the letters. */}
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                      <span aria-hidden style={{ width: 3, height: 13, borderRadius: "var(--r-pill)", background: t.accent }} />
                      <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--color-oink)" }}>
                        {t.name}
                      </span>
                    </span>
                    {/* ⛔ MOTION SOURCE · motion://ui/react/pricing-tiers-morph
                        — its price swap, the blurred `popLayout` exchange the
                        section uses for the billing line. Its OTHER half, the
                        digit-by-digit `AnimateNumber` roll, was built first and
                        taken out: motion-plus renders a measurement copy of
                        every digit section, and `npm run measure` read the tab
                        110 elements and 86 text nodes heavier for two prices.
                        A round whose whole subject is subtraction does not pay
                        that for a nicer transition on a figure that changes
                        twice a visit. The free tier has no digits and keeps
                        its word. */}
                    <span style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
                      {t.monthly > 0 ? (
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.span
                            key={yearly ? "y" : "m"}
                            className="display" data-figure={t.price}
                            style={{ fontSize: "clamp(32px, 4vw, 46px)", lineHeight: 0.9, display: "inline-block" }}
                            initial={reduced ? false : { opacity: 0, filter: "blur(5px)", transform: "translateY(7px)" }}
                            animate={{ opacity: 1, filter: "blur(0px)", transform: "translateY(0px)" }}
                            exit={reduced ? { opacity: 0 } : { opacity: 0, filter: "blur(5px)", transform: "translateY(-7px)" }}
                            transition={reduced ? { duration: 0 } : UI}
                          >£{yearly ? perMonthYearly(t.monthly) : t.monthly}</motion.span>
                        </AnimatePresence>
                      ) : (
                        <span className="display" data-figure={t.price} style={{ fontSize: "clamp(32px, 4vw, 46px)", lineHeight: 0.9 }}>{t.price}</span>
                      )}
                      <span style={{ fontSize: 13, color: "var(--color-oink-2)" }}>
                        {t.monthly > 0 && yearly ? "a month, paid for the year" : t.per}
                      </span>
                    </span>
                  </div>
                </div>

                {/* The score block. The bar is gone — it is the ladder's job now,
                    and a bar that encodes the card it is on encodes nothing.
                    ⛔ ScrambleText is RE-BOUND, not removed: only the rows whose
                    value actually differs from the plan you are on churn. Those
                    rows are the reason to pay. A row that does not change must
                    not move. motion://docs/react/react-scramble-text, demo
                    motion://examples/react/scramble-text-hover. */}
                <div style={{ display: "grid", gap: 7, position: "relative" }}>
                  {t.caps.map((c, j) => {
                    const differs = !!current && current.caps[j]?.display !== c.display;
                    return (
                      <div key={c.key} style={{
                        display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline",
                        paddingBottom: 6, borderBottom: "1px solid rgba(255,255,255,.07)",
                      }}>
                        <span style={{ fontSize: 13, color: "var(--color-oink-2)", lineHeight: 1.3 }}>{c.short ?? c.label}</span>
                        <span className="fig" data-figure={c.display} style={{
                          fontSize: 13, fontWeight: 700, letterSpacing: "-0.02em", whiteSpace: "nowrap",
                          color: differs ? "var(--color-oink)" : "var(--color-oink-2)",
                        }}>
                          <ScrambleText active={lit === t.id && differs && !reduced} duration={0.55} chars={c.display}>{c.display}</ScrambleText>
                        </span>
                      </div>
                    );
                  })}
                </div>

                {t.came && (
                  <span style={{
                    position: "relative", display: "inline-flex", alignItems: "center", gap: 8, alignSelf: "start",
                    padding: "7px 13px", borderRadius: "var(--r-pill)",
                    background: "var(--color-oink)", color: "var(--color-brand-deep)", fontSize: 11.5, fontWeight: 700,
                  }}>
                    The {t.came} frame is here
                  </span>
                )}

                {t.opens && t.opens.length > 0 && (
                  <div style={{ display: "grid", gap: 8, position: "relative", paddingTop: 4, borderTop: "1px solid rgba(255,255,255,.1)" }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".13em", textTransform: "uppercase", color: "var(--color-oink-2)" }}>
                      What opens here
                    </span>
                    {t.opens.map((line, k) => (
                      <Unlock key={line} line={line} accent={t.accent} delay={k * 0.11} reduced={!!reduced} />
                    ))}
                  </div>
                )}

                <span style={{ display: "grid", marginTop: "auto", ["--tier-accent" as string]: t.accent }}>
                  <SwitchTier to={t.id as PaidTier} name={t.name} current={t.current}
                    opens={t.opens ?? []} losing={t.losing} />
                </span>
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* §AC2 · HIS WORKED EXAMPLE, BUILT.
   "On the premium tab, for the different tier cards, the new features unlocked
   at each tier — when described, you can make the text animated."

   So the description writes itself in when the card comes into view, word by
   word, the way the landing page's statement resolves — and for the same
   reason it resolves in COLOUR rather than opacity: at rest every word is
   already legible, which is this product's first rule.

   ⛔ ROUND NINE · "legible at rest" was the claim and it was not true. The rest
   variant was `--color-oink-3`, measured at 4.14:1 on brand-deep before any
   scroll, and `viewport={{ once: true, amount: 0.6 }}` meant a 390 screen that
   never puts 60% of a 679px card on view left it there permanently. The rest
   state is `--color-oink-2` now — 8.94:1, readable before anything fires — and
   coming into view sharpens it the rest of the way. */
function Unlock({
  line, accent, delay, reduced,
}: { line: string; accent: string; delay: number; reduced: boolean }) {
  const words = line.split(" ");
  return (
    <motion.span
      initial="rest" whileInView="lit" viewport={{ once: true, amount: 0.25 }}
      style={{ display: "grid", gridTemplateColumns: "14px minmax(0,1fr)", gap: 9, alignItems: "start" }}
    >
      <motion.span aria-hidden
        variants={{ rest: { background: "rgba(255,255,255,.18)" }, lit: { background: accent } }}
        transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : delay + words.length * 0.028 }}
        style={{ width: 8, height: 8, borderRadius: 2, marginTop: 5 }}
      />
      <span style={{ fontSize: 13, lineHeight: 1.45 }}>
        {words.map((w, i) => (
          <motion.span key={`${w}-${i}`}
            variants={{ rest: { color: "var(--color-oink-2)" }, lit: { color: "var(--color-oink)" } }}
            transition={{ duration: reduced ? 0 : 0.26, delay: reduced ? 0 : delay + i * 0.028 }}
          >{w}{i < words.length - 1 ? " " : ""}</motion.span>
        ))}
      </span>
    </motion.span>
  );
}
