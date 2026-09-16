"use client";
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { ScrambleText } from "motion-plus/react";
import { Icon, type IconName } from "./icons";
import { SwitchTier } from "./Switch";
import type { PaidTier } from "@/lib/pricing";

/* PREMIUM — vivid, and more as the tier rises.
   Research: Suno (refero style 9844e7bf) sits everything on a deep black-brown
   canvas with a grainy neon haze glowing amber and magenta through it, large
   centred type, rounded cards floating at a slight angle, and exactly one vivid
   gradient pill as the brightest thing on the screen. Tapbots Ivory (5d141a29)
   for the second detail: an accent colour used as punctuation, and large radii
   that keep the geometry friendly rather than severe.

   So the tiers escalate visually as they escalate in what they allow. Standard
   is quiet. Operator carries a warm halo. House carries a conic sheen that
   turns continuously and a lifted, tilted card. Hovering one raises it and
   dims the others — which is what "the higher tiers feel like more" means when
   it is drawn instead of written. */

export type TierView = {
  id: string; name: string; price: string; per: string;
  icon: IconName; accent: string; glow: string;
  limits: [string, string][];
  /* §AC2 · what OPENS at this tier, described — and the description moves */
  opens?: string[];
  /** what a move DOWN to this tier would take away */
  losing?: string[];
  current: boolean;
  /* 0..1 — how far this tier sits along the range of what any tier allows */
  heft: number;
};

export function Tiers({ tiers }: { tiers: TierView[] }) {
  const reduced = useReducedMotion();
  const [lit, setLit] = React.useState<string | null>(null);

  return (
    <div className="tiers" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(286px, 1fr))", gap: 18, alignItems: "stretch" }}>
      {tiers.map((t, i) => {
        const dim = lit !== null && lit !== t.id;
        const top = t.heft >= 0.99;
        return (
          <motion.div
            key={t.id}
            id={`plan-${t.id}`}
            onMouseEnter={() => setLit(t.id)}
            onMouseLeave={() => setLit(null)}
            initial={false}
            animate={reduced ? {} : {
              y: lit === t.id ? -10 : 0,
              rotate: lit === t.id ? 0 : (i - 1) * 0.7,
              filter: dim ? "saturate(0.55) brightness(0.82)" : "saturate(1) brightness(1)",
            }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            style={{ scrollMarginTop: 76, position: "relative", borderRadius: "var(--r-room)", minWidth: 0, isolation: "isolate" }}
          >
            {/* the halo — it is the tier's own weight, drawn */}
            <span aria-hidden className={top ? "tier-sheen" : undefined} style={{
              position: "absolute", inset: -1, borderRadius: "calc(var(--r-room) + 1px)", zIndex: 0,
              background: top
                ? `conic-gradient(from var(--tier-turn, 0deg), ${t.accent}, ${t.glow}, ${t.accent}, ${t.glow}, ${t.accent})`
                : `linear-gradient(150deg, ${t.accent}, ${t.glow})`,
              opacity: 0.22 + t.heft * 0.62,
            }} />
            <div style={{
              position: "relative", zIndex: 1, margin: 1.5, borderRadius: "calc(var(--r-room) - 1.5px)",
              background: "var(--color-brand-deep)", color: "var(--color-oink)",
              padding: 26, display: "grid", gap: 20, alignContent: "start", height: "calc(100% - 3px)",
              overflow: "hidden",
            }}>
              {/* Suno's haze: a soft glow bleeding up from behind the card head */}
              <span aria-hidden style={{
                position: "absolute", left: "-20%", top: "-40%", width: "140%", height: "78%",
                background: `radial-gradient(60% 60% at 50% 60%, ${t.glow} 0%, transparent 72%)`,
                opacity: 0.1 + t.heft * 0.4, pointerEvents: "none",
              }} />

              <div style={{ position: "relative", display: "grid", gap: 14 }}>
                <span style={{
                  width: 40, height: 40, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center",
                  background: t.accent, color: "#fff",
                }}><Icon name={t.icon} size={21} /></span>
                <div style={{ display: "grid", gap: 5 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: t.accent }}>
                    {t.name}
                  </span>
                  <span style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
                    <span className="display" data-figure={t.price} style={{ fontSize: "clamp(34px, 4vw, 46px)", lineHeight: 0.9 }}>{t.price}</span>
                    <span style={{ fontSize: 13, color: "var(--color-oink-3)" }}>{t.per}</span>
                  </span>
                </div>
              </div>

              <div style={{ display: "grid", gap: 9, position: "relative" }}>
                {t.limits.map(([k, v], j) => (
                  <div key={k} style={{ display: "grid", gap: 5 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
                      <span style={{ fontSize: 12.5, color: "var(--color-oink-2)" }}>{k}</span>
                      {/* §M3 · MOTION SOURCE · Motion+'s `ScrambleText`
                          (motion://docs/react/react-scramble-text, demonstrated
                          at motion://examples/react/scramble-text-hover). 1kb,
                          rendered through motion values so it never re-renders
                          React.

                          HIS EXAMPLE, APPLIED TO THE THING THAT ACTUALLY
                          DIFFERS. He asked for the features to animate as they
                          are described; the description is already resolving
                          word by word below. The FIGURES are what changes
                          between one plan and the next, so those churn and
                          settle when a person hovers a card to compare it —
                          which is the only moment the comparison is being made.

                          `chars` is the value's own characters, so a number
                          scrambles through digits and "no cap" through its own
                          letters: it reads as a figure resolving, never as
                          noise. ⛔ AT REST the true value is the child, in the
                          served HTML, and `active` is false until a pointer
                          arrives — so it is never a figure nobody can read. */}
                      <span className="fig" data-figure={v} style={{ fontSize: 13.5, fontWeight: 700 }}>
                        <ScrambleText active={lit === t.id && !reduced} duration={0.55} chars={v}>{v}</ScrambleText>
                      </span>
                    </div>
                    <span style={{ display: "block", height: 3, borderRadius: "var(--r-pill)", background: "rgba(255,255,255,.09)", overflow: "hidden" }}>
                      <motion.span
                        initial={false}
                        animate={{ scaleX: v === "no cap" ? 1 : 0.18 + t.heft * 0.78 }}
                        transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 20, delay: j * 0.03 }}
                        style={{ display: "block", height: "100%", borderRadius: "var(--r-pill)", transformOrigin: "left", background: t.accent }}
                      />
                    </span>
                  </div>
                ))}
              </div>

              {/* ⛔ §AA3 · the label was not centred on any of the three. The
                  button had an explicit height and no centring, so the text sat
                  wherever the global reset left it. It is centred on both axes
                  now, and the fill is solid — a gradient on a button is the one
                  place this product had left one. */}
              {t.opens && t.opens.length > 0 && (
                <div style={{ display: "grid", gap: 8, position: "relative", paddingTop: 4, borderTop: "1px solid rgba(255,255,255,.1)" }}>
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".13em", textTransform: "uppercase", color: t.accent }}>
                    What opens here
                  </span>
                  {t.opens.map((line, k) => (
                    <Unlock key={line} line={line} accent={t.accent} delay={k * 0.11} reduced={!!reduced} />
                  ))}
                </div>
              )}

              {/* §AA3 · the label was not centred on any of the three — and the
                  button did nothing at all. See Switch.tsx. */}
              <span style={{ display: "grid", ["--tier-accent" as string]: t.accent }}>
                <SwitchTier to={t.id as PaidTier} name={t.name} current={t.current}
                  opens={t.opens ?? []} losing={t.losing} />
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

/* §AC2 · HIS WORKED EXAMPLE, BUILT.
   "On the premium tab, for the different tier cards, the new features unlocked
   at each tier — when described, you can make the text animated."

   So the description writes itself in when the card comes into view, word by
   word, the way the landing page's statement resolves — and for the same
   reason it resolves in COLOUR rather than opacity: at rest every word is
   already legible, which is this product's first rule. Coming into view
   sharpens the sentence from the card's muted ink to full, left to right, and
   the accent square fills at the end of it. */
function Unlock({
  line, accent, delay, reduced,
}: { line: string; accent: string; delay: number; reduced: boolean }) {
  const words = line.split(" ");
  return (
    <motion.span
      initial="rest" whileInView="lit" viewport={{ once: true, amount: 0.6 }}
      style={{ display: "grid", gridTemplateColumns: "14px minmax(0,1fr)", gap: 9, alignItems: "start" }}
    >
      <motion.span aria-hidden
        variants={{ rest: { background: "rgba(255,255,255,.18)" }, lit: { background: accent } }}
        transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : delay + words.length * 0.028 }}
        style={{ width: 8, height: 8, borderRadius: 2, marginTop: 5 }}
      />
      <span style={{ fontSize: 12.5, lineHeight: 1.45 }}>
        {words.map((w, i) => (
          <motion.span key={`${w}-${i}`}
            variants={{ rest: { color: "var(--color-oink-3)" }, lit: { color: "var(--color-oink)" } }}
            transition={{ duration: reduced ? 0 : 0.26, delay: reduced ? 0 : delay + i * 0.028 }}
          >{w}{i < words.length - 1 ? " " : ""}</motion.span>
        ))}
      </span>
    </motion.span>
  );
}
