"use client";
import * as React from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";

/* §AB2 · WHAT PANTARA IS, AND YOU READ IT BY SCROLLING.

   He said the copy after the title was not relevant and should summarise what
   Pantara is. So it does — and the way you read it is the animation, rather than
   the animation being something that happens near it.

   Reference, taken from the Motion codex rather than from refero, because refero
   holds static styles and this is a motion problem: Motion's own "Scroll word
   reveal" example (motion://examples/react/text-scroll-word-reveal, MotionScore
   S). A sticky stage, a hairline progress rule down the left that fills with
   scrollYProgress, and each word transformed across its own slice of the range
   so the sentence resolves left to right as you descend.

   ⛔ ONE CHANGE, AND IT IS THE STANDING RULE: the example resolves opacity from
   0.15 to 1. Our at-rest gate would fail that correctly — text at 0.15 is text
   nobody can read, and this product's first rule is that a surface is complete
   before anything scrolls. So the words resolve in COLOUR instead, from the
   page's own muted ink to full ink. Every word is legible in the served HTML,
   and scrolling sharpens it rather than switching it on. */

/* ⛔ THE RESTING COLOUR WAS TOO LIGHT TO READ, WHICH MAKES IT A START VALUE.
   `--color-ink-4` is #b8b1bd on #fbf9f7 paper: about 1.9:1. The comment below
   correctly says the words must be legible before anything scrolls, and then
   set them to a grey nobody can read — which is the at-rest rule broken in the
   same element that states it. `--color-ink-2` is #5c5265, over 7:1, and the
   resolve to full ink is still plainly visible. */
const START = "var(--color-ink-2)";
const END = "var(--color-ink)";
const SPREAD = 0.74;
const WORD = 0.22;

function range(i: number, n: number) {
  const start = n <= 1 ? 0 : (i / (n - 1)) * SPREAD;
  return { start, end: Math.min(1, start + WORD) };
}

function Word({
  children, progress, index, count, reduced, accent,
}: {
  children: string; progress: MotionValue<number>;
  index: number; count: number; reduced: boolean; accent?: string;
}) {
  const r = range(index, count);
  const color = useTransform(progress, [r.start, r.end], [START, accent ?? END]);
  return <motion.span style={reduced ? { color: accent ?? END } : { color }}>{children}</motion.span>;
}

export function Statement({
  text, kicker, accentWords = [], stage = "200vh",
}: { text: string; kicker: string; accentWords?: string[];
  /** how far you scroll for the words to resolve. See the note on the section. */
  stage?: string }) {
  const ref = React.useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const words = text.split(" ");

  return (
    /* ⛔ ROUND THREE §6 · 900 PIXELS OF THIS STAGE HELD NOTHING. `minHeight:
       200vh` gave one paragraph 1,800px, of which the sticky child uses the
       first 900 — so screenful 2 of the front door contained ZERO text elements,
       measured. The stage only has to be long enough for the words to resolve as
       you read them, and `stage` says how long rather than assuming twice the
       viewport. The mechanism is unchanged. */
    <section ref={ref} style={{ minHeight: stage, position: "relative" }} aria-label={text}>
      <div style={{
        position: "sticky", top: 0, minHeight: "100dvh", display: "flex", alignItems: "center",
        padding: "clamp(48px, 8vh, 96px) clamp(15px, 3.4vw, 44px)",
      }}>
        <div style={{
          width: "100%", maxWidth: 1180, margin: "0 auto",
          display: "grid", gridTemplateColumns: "2px minmax(0,1fr)", gap: "clamp(20px, 3vw, 44px)", alignItems: "stretch",
        }} className="st-grid">
          {/* the rule that fills as you go (Motion's own progress element) */}
          <span aria-hidden className="st-rule" style={{ position: "relative", width: 2, alignSelf: "stretch", minHeight: 160, overflow: "hidden", background: "var(--color-line)", display: "block" }}>
            <motion.span
              style={{ position: "absolute", inset: 0, display: "block", background: "var(--color-ink)", transformOrigin: "top", scaleY: reduced ? 1 : scrollYProgress }}
            />
          </span>
          <div style={{ display: "grid", gap: "clamp(20px, 3vh, 32px)" }}>
            <span className="fig" style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
              {kicker}
            </span>
            <p aria-hidden style={{
              margin: 0, maxWidth: "30ch",
              fontSize: "clamp(24px, 3.3vw, 48px)", lineHeight: 1.16, letterSpacing: "-0.032em",
              fontWeight: 700, textWrap: "balance",
            }} className="display">
              {words.map((w, i) => (
                <React.Fragment key={`${w}-${i}`}>
                  <Word progress={scrollYProgress} index={i} count={words.length} reduced={!!reduced}
                    accent={accentWords.includes(w.replace(/[^A-Za-z]/g, "")) ? "var(--color-brand)" : undefined}>
                    {w}
                  </Word>
                  {i < words.length - 1 ? " " : null}
                </React.Fragment>
              ))}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
