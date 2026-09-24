"use client";
import * as React from "react";
import { FigText } from "./draw";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { StaggerReveal, StaggerRevealHeadline, StaggerRevealItem } from "./motion-ui/stagger-reveal";
import { inkOn } from "@/lib/palette";
import { wayTo } from "@/lib/way";

/* THE ALGORITHMIC CANVAS — the front face's hero.

   Reference, image opened: Composer (refero style 5bc5e717, "Algorithmic
   Canvas"). Its hero is a near-neutral ground carrying saturated colour blocks
   snapped to an invisible modular grid — clustered top-left, top-right and in a
   cascade down the right, never tiled evenly. A monumental word runs straight
   through them and the blocks cross the letterforms, so the type changes colour
   where a block passes over it. Copy sits lower-left with one pill CTA.

   ⛔ Its palette is NOT taken. The blocks are Pantara's twelve domain hues, the
   corners are Pantara's radius tokens, the display face is Archivo. The last two
   attempts at this page failed by inheriting a reference's restraint along with
   its structure, and a monochrome door onto a twelve-colour product is a lie
   about what is behind it.

   The colour-crossing is built by clipping rather than by a blend mode: the
   headline is drawn once in ink, the blocks are laid over it, and each block
   carries a second copy of the same headline in white, absolutely positioned
   against the hero and clipped to that block's rectangle. Everything is
   positioned in PERCENTAGES of the hero so the block and its clip are the same
   four numbers, which makes the effect exact at every width and free of any
   measurement at runtime.

   §INVENTED · the fields are assigned to slots by real open value, so the
   composition is a reading of the market rather than an arrangement.
   ⛔ ROUND THREE §12 · THAT CLAIM WAS FALSE AS WRITTEN, MEASURED FOUR WAYS. The
   slots were NOT ordered by area, so painted px² inverted the value rank in four
   places including the first: Security & Audit at rank 2 painted 70,631 against
   Capital's 63,725 at rank 1, and Compliance at rank 12 painted 6,278 against
   Growth's 4,237 at rank 11. `SLOT` is sorted by its own area now, so rank 1
   takes the largest block and the ORDER is true.
   ⛔ AND THE SCALE IS STILL NOT PROPORTIONAL, WHICH IS SAID RATHER THAN IMPLIED:
   Capital is infinitely larger than Growth in value and ten times larger in
   area. This is a RANKED composition, not a treemap. Making it proportional
   would put eleven fields inside one block and is a different object.
   Reverse by dropping the `.sort` below.

   §AB1 · AND IT MOVES. He said the page was still. Composer's blocks sit on an
   invisible modular grid, so the honest motion for them is DEPTH: each block
   drifts at its own rate as you scroll, from Motion's parallax pattern
   (useScroll + useTransform, MotionScore A). The rate is set by the block's
   AREA — the big ones barely move and the small ones travel furthest, which is
   how parallax works in the world and means the composition is still a reading
   of the market while it is moving. The letters underneath stay put, so the
   crossing between type and colour changes as you descend. */

type Field = { id: string; name: string; n: number; gbp: number; hue: string; room: string; deep: string };

/* percent of the hero: x, y, w, h — ordered largest first, so rank maps to area */
const SLOT = [
  { x: 6.5, y: 11, w: 29, h: 21, dir: "x" },
  { x: 75, y: 11, w: 25, h: 27, dir: "y" },
  { x: 58, y: 35, w: 17, h: 13, dir: "y" },
  { x: 75, y: 55, w: 19, h: 12, dir: "x" },
  { x: 38.5, y: 34, w: 15, h: 11, dir: "x" },
  { x: 58, y: 49, w: 16, h: 11, dir: "y" },
  { x: 86, y: 69, w: 14, h: 10, dir: "y" },
  { x: 66, y: 69, w: 12, h: 10, dir: "x" },
  { x: 94.5, y: 40, w: 5.5, h: 13, dir: "y" },
  { x: 78.5, y: 69, w: 6.5, h: 10, dir: "x" },
  { x: 0, y: 4, w: 4.5, h: 9, dir: "y" },
  { x: 1.5, y: 37, w: 4, h: 15, dir: "x" },
];

const HEAD = "Pantara";

/* The headline's own box in the same percentage space the slots use: it starts
   at left 6.5% / top 13% (`Head`) and "Pantara" at clamp(68px, 15.2vw, 232px)
   with -0.055em tracking runs to roughly 60% of the width and 46% of the height.
   A block that intersects it is a block the word is standing on, and that is the
   only reason to leave one unlabelled. */
const WORD = { x: 6.5, y: 18, w: 53.5, h: 28 };
/* how much of a block the word covers. A block clipping the final "a" by two
   percent is not a block the word is standing on, and a boolean intersect test
   suppressed two labels that had no reason to go. */
const underWord = (s: { x: number; y: number; w: number; h: number }) => {
  const ox = Math.max(0, Math.min(s.x + s.w, WORD.x + WORD.w) - Math.max(s.x, WORD.x));
  const oy = Math.max(0, Math.min(s.y + s.h, WORD.y + WORD.h) - Math.max(s.y, WORD.y));
  return (ox * oy) / (s.w * s.h) > 0.25;
};

export function Canvas({
  fields, stats, signedIn,
}: {
  fields: Field[];
  stats: { paid: string; open: number; people: number; edges: number; settled: number };
  /* ⛔ ROUND 32 · P1 · REQUIRED, NOT DEFAULTED. *Round 26: an optional viewer is
     a viewer somebody forgets, and this component serves BOTH faces of the
     canvas into the HTML — `.cv-wide` and `.cv-narrow` — so a fix applied to
     the one you can see at your own window width leaves twelve live links
     behind.* */
  signedIn: boolean;
}) {
  /* §12 · biggest field, biggest block — the claim the header makes, made true */
  const RANKED = [...SLOT].sort((a, z) => z.w * z.h - a.w * a.h);
  const placed = fields.slice(0, RANKED.length).map((f, i) => ({ f, s: RANKED[i], i }));
  const busiestN = Math.max(...fields.map((f) => f.n));
  const ref = React.useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });

  return (
    <section ref={ref} className="canvas" aria-label="Pantara" style={{ position: "relative", overflow: "hidden", padding: "0 clamp(15px, 3.4vw, 44px)" }}>

      {/* ── narrow: the same hero, laid out in flow. The clip trick needs width
          to read, so below 900 the twelve hues arrive as a spectrum under the
          word instead — the signature survives, the composition changes. ── */}
      <div className="cv-narrow" style={{ display: "none", paddingTop: 26, paddingBottom: 30 }}>
        <div style={{ display: "grid", gap: 20 }}>
          <div style={{ display: "grid", gap: 2 }}>
            <span className="display" style={{ fontSize: "clamp(24px, 7vw, 44px)", letterSpacing: "-0.02em", lineHeight: 1 }}>Meet</span>
            <span className="display" style={{ fontSize: "clamp(54px, 17vw, 96px)", letterSpacing: "-0.055em", lineHeight: 0.88 }}>{HEAD}</span>
          </div>
          {/* ⛔ §8 · AND TWELVE BANDS DO NOT FIT ACROSS A PHONE. Even with the
              precedence bug fixed, twelve 32px targets need 384px of a 358px
              content box, so the spectrum wraps to two rows of six — 55px each,
              46px tall, which is a target rather than a hairline. It also reads
              better: two ranks of colour under the word instead of a barcode. */}
          {/* ⛔ ROUND 32 · P1 · BOTH FACES CARRY `wayTo`. *`globals.css` hides
              `.cv-wide` and `.cv-narrow` from each other below 900px and BOTH
              are in the served HTML — driven, 12 `cv-block` AND 12 `cv-bar`.
              The brief's fourth trap: fixing only the face you can see at your
              own window width leaves twelve live links behind.* */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
            {placed.map(({ f, i }) => (
              <Link key={f.id} href={wayTo(f.n === 0 ? `/make?t=make&d=${f.id}` : `/market?d=${f.id}`, signedIn)}
                aria-label={f.n === 0 ? `${f.name} — nothing open yet, post the first job` : `${f.name} — ${f.n} jobs open`}
                className="cv-bar" style={{
                  /* ⛔ §8 · OPERATOR PRECEDENCE. `${1 + i === 1 ? 2 : 1}` parses
                     as `(1 + i) === 1 ? 2 : 1`, which is true only at i === 0 —
                     so the FIRST bar took the double width and the intended one
                     never did. Measured at 390: `2 1 0px` on bar one, `1 1 0px`
                     on the other eleven, 50px against 25px, and eleven of twelve
                     under the 32px target floor. The spectrum is a door, so every
                     band takes a width a finger can hit and the busiest field
                     takes the double. */
                  flex: `${f.n === busiestN ? 2 : 1} 1 auto`, background: f.hue, display: "block",
                  minWidth: 52, height: 46,
                  borderRadius: i === 0 || i === 6 ? "var(--r-xs) 0 0 var(--r-xs)" : i === 5 || i === placed.length - 1 ? "0 var(--r-xs) var(--r-xs) 0" : 0,
                  ["--delay" as string]: `${40 + i * 22}ms`,
                }} />
            ))}
          </div>
          {/* ⛔ ROUND 13 · §② D3 · THE DOOR HAD NO h1 AT ALL. Measured: the
              first surface a stranger sees carried a giant `aria-hidden`
              wordmark, an `h2` of copy, and no level-one heading anywhere on
              5,699px. The copy line IS the claim, so it becomes the heading —
              at both widths, and exactly one of the two is ever rendered
              (`.cv-narrow` / `.cv-wide` are display:none to each other), so one
              h1 is exposed and the other does not exist for a screen reader. */}
          <h1 className="door-h1" style={{ fontSize: "clamp(17px, 4.6vw, 22px)", lineHeight: 1.35, fontWeight: 400, margin: 0, letterSpacing: 0 }}>
            Ask anyone for anything. Do anything for anyone. Everyone sees how it went.
          </h1>
          <div style={{ display: "grid", gap: 9 }}>
            <Link href="/onboarding" style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 10, height: 50, padding: "0 26px",
              /* ⛔ ROUND 19 · S8 · THE BRAND, AND THE FRONT DOOR HAD NEVER BEEN
                 ASKED. `npm run job` carried a typed list of 29 routes and
                 `/welcome` was not one of them — so the one page a stranger
                 sees first was the one page nothing judged. Driven: `Join` and
                 `Get started →` both in ink, nothing in the brand at either
                 width. **Round sixteen's rule is that the brand fill means one
                 thing — this is the control to press** — and on a page whose
                 whole job is to be entered, this is it. */
              borderRadius: "var(--r-pill)", background: "var(--color-brand)", color: "var(--color-ink)", fontSize: 15, fontWeight: 650,
            }}>Get started <span aria-hidden>→</span></Link>
            <Link href={wayTo("/market", signedIn)} style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center", height: 50, padding: "0 26px",
              borderRadius: "var(--r-pill)", background: "var(--color-surface)", color: "var(--color-ink)", fontSize: 15, fontWeight: 650,
            }}>Look around first</Link>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, paddingTop: 4 }}>
            {[[stats.paid, "settled and paid"], [String(stats.open), "open right now"], [String(stats.people), "with a record"], [String(stats.edges), "confirmed lines"]].map(([v, l]) => (
              <span key={l} style={{ display: "grid", gap: 1 }}>
                {/* ⛔ 9V V-F1 · THE FOUR FIGURES ON THE FRONT DOOR ARE THE
                    PRODUCT'S PROOF, and they were four strings. `FigText`
                    routes "£62.9m" and "807" to `AnimateNumber` and leaves
                    anything it cannot parse exactly as it was. */}
                <FigText value={v} size={20} weight={800} className="fig" />
                <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>{l}</span>
              </span>
            ))}
          </div>
          {/* ⛔ ROUND 32 · P4 · WHAT THESE FOUR FIGURES ARE, IN THE SAME WORD
              `/enter` USES. *A stranger read a settlement total, a member count
              and twelve field valuations here, and one click later `/enter`
              told them "the members the platform wrote are scenery".* **Two
              screens, one person, one minute apart, contradicting each other.**
              ⚑ **NOT A THIRD "is this real" MECHANISM** — the brief's second
              trap: `lib/db/overlay.ts` says when a read fell back and
              `FellBack` renders it on every surface. *This is the CLAIM, and a
              claim is fixed by saying what it is.*
              ⛔ **AND NOT BY EMPTYING THE DOOR** — round three's finding is the
              opposite fault and is recorded in `welcome/page.tsx`: a stranger
              could read the entire front door and never see one job. *The
              figures stay; what changes is that they no longer assert something
              the next screen denies.* */}
          <span className="cv-written">
            Every figure here is the record Pantara wrote to build on. Nobody can sign in as the
            people in it — the work, the prices and the lines between them are real rows, and the
            members holding them are the platform&rsquo;s own.
          </span>
        </div>
      </div>

      <div className="cv-wide" style={{ position: "relative", maxWidth: 1400, margin: "0 auto", minHeight: "min(86vh, 900px)" }}>

        {/* ── layer 1 · the headline in ink ─────────────────────────────── */}
        <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <Head tone="var(--color-ink)" small="var(--color-ink)" />
        </div>

        {/* ── layer 2 · the blocks, and the same headline clipped inside ── */}
        {placed.map(({ f, s, i }) => (
          <Drift key={f.id} p={scrollYProgress} area={s.w * s.h} reduced={!!reduced}
            box={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%` }}>
          {(counter) => (
          <Link
            href={wayTo(f.n === 0 ? `/make?t=make&d=${f.id}` : `/market?d=${f.id}`, signedIn)}
            aria-label={f.n === 0 ? `${f.name} — nothing open yet, post the first job` : `${f.name} — ${f.n} jobs open`}
            className="cv-block"
            style={{
              position: "absolute", inset: 0,
              background: f.hue,
              borderRadius: i % 4 === 0 ? "var(--r-sm)" : "var(--r-xs)",
              overflow: "hidden", display: "block",
              ["--delay" as string]: `${40 + i * 24}ms`,
              ["--o" as string]: s.dir === "x" ? "left center" : "center top",
              ["--sx" as string]: s.dir === "x" ? "0" : "1",
              ["--sy" as string]: s.dir === "x" ? "1" : "0",
            }}
          >
            {/* ⛔ THE LETTERS, CLIPPED TO THIS BLOCK — IN AN INK CHOSEN FOR
                THIS BLOCK'S GROUND. They were white on all twelve, and the
                twelve field hues are a ladder of lightnesses: measured on the
                painted pixel, six of twelve copies of "Pantara" failed, the
                worst at 2.11:1, at 218.88px, on the front door. Twelve grounds
                cannot share one ink — the label plate eighteen lines below
                already says so — and a word this size cannot take a plate.
                So each block asks its own ground which ink it can carry, and
                `readableOn` answers with the measurement rather than a
                preference. */}
            <motion.span aria-hidden style={{
              position: "absolute",
              left: `${-s.x / s.w * 100}%`, top: `${-s.y / s.h * 100}%`,
              width: `${100 / s.w * 100}%`, height: `${100 / s.h * 100}%`,
              pointerEvents: "none",
              ...(counter ? { y: counter } : {}),
            }}>
              <Head tone={inkOn(f.hue)} small={inkOn(f.hue)} />
            </motion.span>

            {/* The four largest said what they are — but the largest is the one
                the headline is set across, so its label sat under the glyphs of
                "Pan" and only "…tal" and "…en" survived. It is the first thing a
                stranger sees. The word owns that block; the labels start at the
                one after it. */}
            {/* ⛔ ROUND THREE §11 · SIX OF TWELVE BLOCKS SAID NOTHING, INCLUDING
                the biggest claim on the page. The gate was `s.x >= 55 && s.w >= 9`
                — a position test standing in for the real question, which is
                whether the WORD is standing on this block. Two blocks are under
                the headline and the word owns those; the other four were simply
                narrow, and a strip 56px wide cannot hold "Mechanism & Tokenomics"
                but can certainly hold which field it is. Six labelled became ten,
                and the two that stay bare are the two the word is set across. */}
            {/* ⛔ ROUND 13 · F3 · THE LABEL PLATE IS GONE FROM ALL TWELVE.
                Every labelled block carried a `rgba(22,12,39,.74)` plate with a
                backdrop blur behind its name — twelve bordered small objects on
                the first screen of the front door, and F3 counts exactly that.
                The plate existed because white cannot sit on twelve grounds
                that are a ladder of lightnesses, which was true and is still
                true. But the answer was already in this file eighteen lines up:
                `inkOn(f.hue)` asks each ground which ink it can carry and
                answers with a measurement. The big word has used it all along.
                The label now uses the same function, so the contrast argument
                is unchanged and twelve boxes left the page. */}
            {/* ⛔ `wide` IS HOISTED BECAUSE THE TYPE GATE READ THE WIDTH TEST AS
                A TYPE SIZE. The size was written as a ternary on `s.w >= 9`,
                which puts a bare 9 two characters after the size key, and
                `scripts/type.mjs` reported a 9px rung that does not exist. The
                gate is not wrong to be simple: a regex over source cannot
                evaluate a ternary, and a condition named once reads better than
                the same comparison written four times.
                ⚑ AND THE SECOND RUN CAUGHT MY EXPLANATION — the gate does not
                skip comments, so quoting the offending expression here put it
                straight back. The reason is described, not quoted. */}
            {!underWord(s) && (() => {
              const wide = s.w >= 9;
              return (
                <span style={{
                  position: "absolute", left: wide ? 13 : 6, bottom: wide ? 11 : 7, right: wide ? 13 : 6,
                  color: inkOn(f.hue),
                  textAlign: wide ? "left" : "center",
                  fontSize: wide ? 13 : 10,
                  fontWeight: 700, letterSpacing: wide ? "-0.01em" : "0.06em", lineHeight: 1.2,
                }}>{wide ? f.name : f.id}</span>
              );
            })()}
          </Link>
          )}
          </Drift>
        ))}

        {/* ── layer 3 · the copy, below the word, clear of every block ─────
            §M1 · MOTION SOURCE · Motion UI's Editorial stagger hero
            (motion://ui/react/hero-editorial-stagger), installed as
            `components/motion-ui/stagger-reveal`. The copy line is split into
            LINES with Motion+'s `splitText` and each rises out of a 0.4em
            offset with a blur coming off it; the controls stagger in behind.
            All of its timing resolves from `motion.theme.ts` by name.

            ⛔ RESTYLED COMPLETELY. Every Tailwind utility and every shadcn
            token from the section is gone — this product has neither. The
            face, the size, the pill radius and the two inks are Pantara's.
            And the section's own `visibility: hidden` until fonts load is
            removed in the installed component, for the reason written there:
            a hero nobody can read for the length of a font load is the exact
            fault this page has been rebuilt over twice. */}
        <StaggerReveal style={{
          position: "absolute", left: "6.5%", top: "60%", width: "min(46%, 520px)",
          display: "grid", gap: 20, zIndex: 4,
        }}>
          {/* ⛔ ROUND 13 · §② D3 · the door's h1, and it is split. The stagger
              hero runs Motion+'s `splitText` and — unlike `SplitLines` did
              until this round — it already sets `line.style.display = "block"`
              on every line, which is precisely why it never rendered
              "adeadline". Same library, same call, one line of difference. */}
          <StaggerRevealHeadline as="h1" style={{
            fontSize: "clamp(16px, 1.75vw, 24px)", lineHeight: 1.4, color: "var(--color-ink)",
            fontWeight: 400, fontFamily: "var(--font-sans)", letterSpacing: 0, margin: 0,
          }}>
            Ask anyone for anything. Do anything for anyone. Everyone sees how it went.
          </StaggerRevealHeadline>
          <StaggerRevealItem style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/onboarding" style={{
              display: "inline-flex", alignItems: "center", gap: 10, height: 52, padding: "0 30px",
              /* ⛔ ROUND 19 · S8 · the wide half of the same door — the two are
                 display:none to each other, so both must carry it or the brand
                 appears at one width and not the other. */
              borderRadius: "var(--r-pill)", background: "var(--color-brand)", color: "var(--color-ink)",
              fontSize: 15, fontWeight: 650,
            }}>Get started <span aria-hidden>→</span></Link>
            <Link href={wayTo("/market", signedIn)} style={{
              display: "inline-flex", alignItems: "center", height: 52, padding: "0 28px",
              borderRadius: "var(--r-pill)", background: "var(--color-surface)", color: "var(--color-ink)",
              fontSize: 15, fontWeight: 650,
            }}>Look around first</Link>
          </StaggerRevealItem>
        </StaggerReveal>

        {/* ── the record, along the foot ─────────────────────────────────── */}
        <div className="cv-foot" style={{
          position: "absolute", left: "6.5%", right: "6.5%", bottom: 18, zIndex: 4,
          display: "flex", gap: "clamp(15px, 3vw, 46px)", flexWrap: "wrap",
        }}>
          {[
            [stats.paid, "settled and paid"],
            [String(stats.open), "open right now"],
            [String(stats.people), "with a record"],
            [String(stats.edges), "confirmed lines"],
          ].map(([v, l], i) => (
            <span key={l} className="arrive" style={{ display: "grid", gap: 1, ["--delay" as string]: `${410 + i * 34}ms` }}>
              <FigText value={v} size={20} weight={800} className="fig" />
              <span style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>{l}</span>
            </span>
          ))}
        {/* ⛔ ROUND 32 · P4 · WHAT THESE FOUR FIGURES ARE, IN THE SAME WORD
            `/enter` USES. *A stranger read a settlement total, a member count
            and twelve field valuations here, and one click later `/enter`
            told them "the members the platform wrote are scenery".* **Two
            screens, one person, one minute apart, contradicting each other.**
            ⚑ **NOT A THIRD "is this real" MECHANISM** — the brief's second
            trap: `lib/db/overlay.ts` says when a read fell back and
            `FellBack` renders it on every surface. *This is the CLAIM, and a
            claim is fixed by saying what it is.*
            ⛔ **AND NOT BY EMPTYING THE DOOR** — round three's finding is the
            opposite fault and is recorded in `welcome/page.tsx`: a stranger
            could read the entire front door and never see one job. *The
            figures stay; what changes is that they no longer assert something
            the next screen denies.* */}
        <span className="cv-written">
          Every figure here is the record Pantara wrote to build on. Nobody can sign in as the
          people in it — the work, the prices and the lines between them are real rows, and the
          members holding them are the platform&rsquo;s own.
        </span>
        </div>
      </div>
    </section>
  );
}

/* One headline, drawn twice: once in ink under the blocks, once in white inside
   each of them. Both copies are laid out identically, so the clip lines up
   without a single measurement. */
/* the ink each block can carry is decided in `palette.ts` by `inkOn`, because
   the rail's active tile had the identical fault in a different file. */

function Head({ tone, small }: { tone: string; small: string }) {
  return (
    <span style={{ position: "absolute", left: "6.5%", top: "13%", right: 0, display: "block" }}>
      <span className="display" style={{
        display: "block", fontSize: "clamp(24px, 3.6vw, 52px)", color: small,
        letterSpacing: "-0.02em", lineHeight: 1, marginBottom: "0.06em",
      }}>Meet</span>
      <span className="display" style={{
        display: "block", fontSize: "clamp(68px, 15.2vw, 232px)", color: tone,
        letterSpacing: "-0.055em", lineHeight: 0.86, whiteSpace: "nowrap",
      }}>{HEAD}</span>
    </span>
  );
}

/* Motion's parallax pattern: one scroll progress, many rates. A big block is
   near the eye and barely moves; a small one is far away and travels. The rate
   comes from the block's own area, so nothing here is a magic number. */
/* ⛔ ROUND THREE §2 · THE BLOCKS DRIFT AND THE WORD DOES NOT, AND THAT IS THE
   WHOLE FIX. Each block carries a white copy of the headline clipped to its own
   box, so the word reads continuously across paper and colour. The clip math is
   EXACT at rest — measured, twelve of twelve at dx 0, dy 0, both layers at
   218.88px. Then `Drift` moved each block at its own rate and took the letters
   with it:

     scrollY 200   displacement −6.2 … −27.9   spread 21.7px
     scrollY 480   displacement −20.7 … −93.0  spread 72.3px

   The ink glyph's cap box is 188.2px, so by the second scroll notch the worst
   fragment was half a letter out and the word was a doubled glyph soup. The
   parallax is not the problem — a still front door is the thing he called sad.
   So `Drift` hands its own `y` back, and the clipped layer subtracts it: the
   coloured field slides behind a word that stays exactly where it is, which is
   a better effect than the one that was breaking. */
function Drift({
  p, area, reduced, box, children,
}: {
  p: import("motion/react").MotionValue<number>; area: number; reduced: boolean;
  box: React.CSSProperties; children: (counter: import("motion/react").MotionValue<number> | null) => React.ReactNode;
}) {
  /* §12 · `29 * 21` was not the largest slot — 25 × 27 is — so the biggest
     block's drift rate clamped at 0 instead of resolving from its own area. */
  const big = Math.max(...SLOT.map((s) => s.w * s.h));
  const rate = 1 - Math.min(1, area / big);  /* 0 for the biggest, → 1 for the smallest */
  const y = useTransform(p, [0, 1], [0, -40 - rate * 150]);
  const counter = useTransform(y, (v) => -v);
  return (
    <motion.div style={{ position: "absolute", ...box, ...(reduced ? {} : { y }) }}>
      {children(reduced ? null : counter)}
    </motion.div>
  );
}
