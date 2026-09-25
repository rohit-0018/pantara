"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Label } from "./prim";
import type { Trust, Part } from "@/lib/trust";

/* ─── ROUND 28 · L4 · THE TRUST SCORE, AND IT COMES APART ───────────────────

   **THE ROW'S END:** *a stranger can look at any member's trust score,
   understand in one sentence what it is made of, and open it into the rows that
   made it.*

   ── ⛔ THE REFERENCE BASE IS `notes/bell-and-score.md` AND IT WAS ASSEMBLED FIRST

   **refero `screens` — Teal "Final Resume Check" `43037b5d`, image OPENED:** a
   composite figure with its components BESIDE it as named rows, each carrying
   its own bar and, at the right of the row, **the count of what is behind it**.
   *That count is what makes a composite figure openable rather than merely
   decomposed — it tells a reader how many rows they would get if they pressed.*

   ⛔ **THREE THINGS REFUSED, AND EACH FOR A STATED REASON:**
   - **the donut.** *A ring is a chart of one number against nothing, and
     `CLAUDE.md` §④ says the reference may never decide what this product looks
     like. refero's `styles` layer decided this is a ruled sheet — `operate.so`
     `a0f473eb`, "printed matter"; `19-86.fr` `7a8c99db`, "an oversized figure as
     a typographic monument over 1px rules".*
   - ⛔ **"IMPROVE ANALYSIS SCORE".** *A score with a button for raising it is a
     score you are being asked to farm.* **There is no control on this component
     at all beyond opening it.**
   - **a component whose only content is a count.** *Teal's "Keyword Usage · 1
     issue" opens into nothing a reader can read.* **Every part here opens into
     named rows, or says in its own words that it has none.**

   **refero `flows` — Teal `2721`:** one composite figure opening one component
   at a time, in place, without leaving the page it is about.

   ── ⛔ MOTION, AND THE ONE THING TAKEN FROM IT ────────────────────────────

   **MOTION SOURCE · the disclosure collapse:** `motion://examples/react/exit-animation`
   (MotionScore S) — an element mounting and unmounting under `AnimatePresence`
   animating height and opacity, `initial`/`animate`/`exit` as that example sets
   them. **AT REST the closed state renders nothing and the open state renders
   its full height in the served markup.**

   **MOTION SOURCE · the bars:** `motion://ui/react/stats-counters`'s `StatRule` —
   `origin-left` `scaleX` growth on the theme's `ui` transition. ⛔ *Implemented
   as `@keyframes draw-rule` in `globals.css` and NOT as a `motion.span`, because
   `initial={{ scaleX: 0 }}` is rendered into the served markup and would leave
   the bar a permanent zero with JavaScript off.* The reason is written beside
   the keyframe.

   ⛔ **`AnimateNumber` (`motion://examples/react/number-counter`) WAS FOUND AND
   REFUSED.** *A counter rolling up from `0` displays `0` — the value this
   product uses to mean "nothing has happened on this account" — on the first
   frame a stranger reads.* **`CLAUDE.md` rule 1: no figure may display its
   animation start value.** The figure is its real value in the served markup.

   ── ⛔ AND THE CONSTRAINT THE WHOLE DESIGN TURNS ON ───────────────────────

   > **NO COMPONENT OF THIS FIGURE IS AN OPINION TYPED BY ANOTHER MEMBER**, so
   > this file renders no rating, no stars, no endorsement and no control for
   > leaving one. *`src/lib/trust.ts` is the arithmetic and the argument.*     */

function Ruler({ part, share, i }: { part: Part; share: number; i: number }) {
  return (
    <span className="tr-track" style={{ display: "grid", gap: 5, minWidth: 0 }}>
      <span style={{ position: "relative", display: "block", height: 3, background: "var(--color-line-2)" }}>
        <span className="tr-fill" style={{
          position: "absolute", inset: "0 auto 0 0", height: 3,
          width: `${Math.max(share > 0 ? 2 : 0, share * 100)}%`,
          background: part.got > 0 ? "var(--color-ink)" : "transparent",
          /* ⚑ the stagger is the theme's `tight`, read from the same custom
             properties the keyframe's curve comes from. */
          ["--delay" as string]: `calc(var(--motion-ui-stagger-tight, 0.04s) * ${i})`,
        }} />
      </span>
    </span>
  );
}

function Grounds({ part }: { part: Part }) {
  return (
    <div style={{ display: "grid", gap: 0, paddingBottom: 14 }}>
      {part.grounds.map((g) => (
        <div key={g.says} style={{
          display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 14,
          alignItems: "baseline", padding: "8px 0", borderTop: "1px solid var(--color-line-2)",
        }}>
          <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
            <span style={{ fontSize: 13, fontWeight: g.held ? 650 : 400, color: g.held ? "var(--color-ink)" : "var(--color-ink-2)" }}>
              {g.says}
            </span>
            {/* ⛔ `G11`'s rule, and round 15 found the opposite eleven times: a
                refusal that does not say what would make it pass is a dead end
                wearing rigour. Shown only when it is NOT held. */}
            {!g.held && g.would && (
              <span style={{ fontSize: 11.5, lineHeight: 1.45, color: "var(--color-ink-3)" }}>{g.would}</span>
            )}
          </span>
          {/* ⛔ A FACT WITH NO POINTS ATTACHED PRINTS NOTHING HERE. *The
              delivery part's three lines are facts the arithmetic is over, not
              grounds that carry a number, and the first version marked them
              with a green "yes" — including "1 job returned or disputed".* */}
          {g.worth > 0 && (
            <span className="fig" style={{
              fontSize: 11.5, fontWeight: 650, whiteSpace: "nowrap",
              color: g.held ? "var(--color-verified-deep)" : "var(--color-ink-3)",
            }}>
              {g.held ? `+${g.worth}` : `0 of ${g.worth}`}
            </span>
          )}
        </div>
      ))}
      {part.open && (
        <Link href={part.open} style={{
          fontSize: 13, fontWeight: 650, paddingTop: 10,
          textDecoration: "underline", textUnderlineOffset: 3,
        }}>
          {/* ⚑ IT DOES NOT SAY "ALL 33 ROWS". *The count is already in the row
              header above, and on the full record page `#accepted` draws those
              events as a countersignature index rather than one line each — a
              link promising a list and landing on a chart is the overclaim
              round 19 named.* */}
          The rows behind it →
        </Link>
      )}
    </div>
  );
}

export function TrustScore({ t, name, isYou = false }: { t: Trust; name: string;
  /** ⛔ WHETHER THE READER IS THE MEMBER. *The only thing it decides is whether
   *  the `Next:` line is drawn.* **This figure is public and a stranger reads it
   *  far more often than its owner does — "enter the code sent to your address"
   *  on somebody else's record is a sentence addressed to the wrong person.**
   *  ⚑ *The grounds below say what is not held either way, as facts.* */
  isYou?: boolean }) {
  const [open, setOpen] = React.useState<string | null>(null);
  const reduced = useReducedMotion();

  return (
    <section id="trust-score" style={{ display: "grid", gap: 18, scrollMarginTop: 76 }}>
      {/* ── the figure, as a typographic monument over the sheet ─────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr)", gap: 28, alignItems: "start" }} className="tr-top">
        <div style={{ display: "grid", gap: 2 }}>
          <Label>Trust</Label>
          <span className="fig display" style={{
            fontSize: "clamp(46px, 7vw, 82px)", fontWeight: 600, letterSpacing: "-0.045em", lineHeight: 0.92,
          }}>
            {t.score}
          </span>
          <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>of 100</span>
        </div>
        <div style={{ display: "grid", gap: 8, minWidth: 0, paddingTop: 4 }}>
          {/* ⛔ THE ONE SENTENCE THE ROW ASKS FOR: "understand in one sentence
              what it is made of". It names the components actually carrying the
              figure, largest first, so it differs between a member who has done
              work and one who has only filled in a form. */}
          <p style={{ fontSize: 15, lineHeight: 1.5, maxWidth: "58ch", color: "var(--color-ink)" }}>{t.made}</p>
          {isYou && t.next && (
            <p style={{ fontSize: 13, lineHeight: 1.5, maxWidth: "58ch", color: "var(--color-ink-3)" }}>
              <b style={{ fontWeight: 700, color: "var(--color-ink-2)" }}>Next:</b> {t.next}
            </p>
          )}
        </div>
      </div>

      {/* ── the sheet. One ruled row per component. ──────────────────────── */}
      <div>
        {t.parts.map((p, i) => {
          const is = open === p.key;
          /* ⛔ THE DARK COMPONENT IS NOT A ROW YOU CAN PRESS AND HAS NO BAR.
              *The brief: "it is the one component excepted from 'opens into its
              rows', because it has none, and the screen says that rather than
              showing a zero."* */
          if (p.notYet) {
            return (
              <div key={p.key} className="tr-part">
                <div className="tr-dark">
                  <span style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
                    {/* ⛔ ROUND 40 · N4 · WHOEVER IS READING, ADDRESSED AS THEMSELVES. */}
                    <span style={{ fontSize: 15, fontWeight: 650, color: "var(--color-ink-2)" }}>{(isYou && p.yourName) || p.name}</span>
                    <span className="fig" style={{ fontSize: 11.5, fontWeight: 650, color: "var(--color-ink-3)" }}>not yet measured</span>
                  </span>
                  <span style={{ fontSize: 11.5, lineHeight: 1.5, maxWidth: "70ch", color: "var(--color-ink-3)" }}>{p.notYet}</span>
                </div>
              </div>
            );
          }
          return (
            <div key={p.key} className="tr-part">
              <button type="button" className="tr-open" aria-expanded={is} aria-controls={`tr-${p.key}`}
                onClick={() => setOpen(is ? null : p.key)}>
                <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
                  <span style={{ fontSize: 15, fontWeight: 650 }}>{(isYou && p.yourName) || p.name}</span>
                  <span style={{ fontSize: 11.5, lineHeight: 1.45, color: "var(--color-ink-3)" }}>{(isYou && p.yourWhat) || p.what}</span>
                </span>
                <Ruler part={p} share={p.of ? p.got / p.of : 0} i={i} />
                <span style={{ display: "grid", gap: 2, justifyItems: "end", whiteSpace: "nowrap" }}>
                  <span className="fig" style={{ fontSize: 17.5, fontWeight: 650, letterSpacing: "-0.03em" }}>
                    {p.got}<span style={{ fontSize: 11.5, fontWeight: 400, color: "var(--color-ink-3)" }}> of {p.of}</span>
                  </span>
                  {/* ⛔ THE TEAL PATTERN: the count of what is behind the row, so
                      a reader knows what pressing gets them. */}
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                    {p.rows === 0 ? "nothing behind it yet" : `${p.rows} ${p.rows === 1 ? "row" : "rows"} · ${is ? "close" : "open"}`}
                  </span>
                </span>
              </button>
              {/* MOTION SOURCE · motion://examples/react/exit-animation (MotionScore S) —
                  height and opacity in and out under AnimatePresence. Closed
                  renders nothing; open renders its full height in the markup. */}
              <AnimatePresence initial={false}>
                {is && (
                  <motion.div id={`tr-${p.key}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: reduced ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
                    style={{ overflow: "hidden" }}>
                    <Grounds part={p} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* ⛔ THE SENTENCE THAT IS THE WHOLE DEPARTURE FROM UBER AND LINKEDIN, AND
          IT IS ON THE SCREEN RATHER THAN ONLY IN THE NOTES. *`BRIEF-15`'s rule:
          when a surface states a rule, something has to read it — here the rule
          is enforced by there being no control, anywhere, for typing an opinion
          about a member.* */}
      <p style={{ fontSize: 11.5, lineHeight: 1.55, color: "var(--color-ink-3)", maxWidth: "76ch" }}>
        {/* ⛔ ROUND 40 · N4 · IT READ "Nobody rates @<him>" TO HIM, ABOUT HIMSELF.
            *A sentence in the third person about the person reading it, on the
            page whose first line is "This is you."* ⛑ **The claim is unchanged
            and only its address is** — the stranger's form is kept verbatim,
            which the acceptance re-checks on an invented member's record. */}
        {isYou
          ? <>Nobody rates you. There is no control anywhere in Pantara for saying what you think of
            somebody, and this figure reads no field that could hold one. Every point above is a row
            somebody had to act to create — an address proven, a check run, a fact filled in, or a job
            two different people both ticked.</>
          : <>Nobody rates {name}. There is no control anywhere in Pantara for saying what you think of
            somebody, and this figure reads no field that could hold one. Every point above is a row
            somebody had to act to create — an address proven, a check run, a fact filled in, or a job
            two different people both ticked.</>}
      </p>
    </section>
  );
}
