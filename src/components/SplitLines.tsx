"use client";
import * as React from "react";
import { animate, stagger, useReducedMotion } from "motion/react";
import { splitText } from "motion-plus";
import { useMotionUITheme } from "./motion-ui/ui-theme";

/* ─── ROUND 9V · V-F2 · THE HEADLINE REVEAL ──────────────────────────────────

   MOTION SOURCE · Motion's `splitText` and the CLIPPED-CONTAINER form of the
   split reveal, motion://docs/react/text-animation ("Split text · Clipped
   containers"), resolved through the MCP and read in full:

       const { lines, words } = splitText(ref.current)
       lines.forEach((line) => { line.style.display = "block";
                                 line.style.overflow = "hidden" })
       animate(words, { y: ["120%", "0%"] }, { delay: stagger(0.04) })

   ⛔ AND THREE THINGS THE SOURCE SAYS THAT DECIDED THE IMPLEMENTATION.

   ① IT IS `splitText` IMPERATIVELY, NOT THE `AnimateText` COMPONENT, AND THAT
   IS A STANDING-RULE-1 DECISION. `AnimateText` takes `variants`, which Motion
   applies as `initial` — and `initial` renders into the SERVED HTML. A
   headline whose served markup carries `y: 120%` is the exact fault V-H1 spent
   this round rooting out, one layer up. Splitting in an effect means the server
   sends the plain headline, whole and readable, and the reveal is added to a
   surface that was already complete. If JavaScript never runs, the page is the
   page.

   ② ⛔ AND THE CLIPPED-CONTAINER FORM IS REFUSED, WHICH IS A CORRECTION TO MY
   OWN FIRST VERSION OF THIS FILE — CAUGHT ON THE RENDERED PAGE AT 390.

   The source offers two shapes: a fade, and a clipped container where each line
   gets `overflow: hidden` and the words travel `y: ["120%", "0%"]`. I took the
   clipped one because it is translate-only and therefore looked like it obeyed
   V-H1. It does not. **A word at `translateY(120%)` behind `overflow: hidden`
   is a word that is HIDDEN — the clip is doing exactly the job `opacity: 0` did
   in every fault this round was opened to root out.** The mechanism is
   different and the class is identical.

   And it failed in practice as well as in principle: at 390 the headline's
   fourth line rendered SHEARED — "when both" cut through the middle of the
   glyphs with the rest of the line gone — because a clip on a line box of a
   `clamp(32px, 5.4vw, 74px)` display face with tight leading cuts the type, and
   because the brand-coloured `<span>` inside the headline gives `splitText` a
   nested element to measure around.

   So: the words travel `travel.enter` — TWELVE PIXELS, the product's own
   entrance distance — and nothing is clipped. If the animation is interrupted,
   orphaned or never runs, the worst state is a word twelve pixels low. Under
   the clip the worst state was a headline with its sentence cut in half.

   ⛔ `splitText` moves the original string to the container's `aria-label`
   before it rewrites the contents — so the sentence a screen reader gets is the
   sentence, not a queue of words. That is the source's own behaviour and it is
   the reason this is worth using over a hand-rolled split.

   ⛔ AND BECAUSE IT REWRITES THE CONTENTS, IT DESTROYS ANY MARKUP INSIDE — which
   is the second thing the rendered page caught. The index's headline has one
   brand-coloured clause, "only when both sides tick it", and after the split it
   came back plain white. **The one emphasis in the product's most important
   sentence, deleted by the mechanism meant to reveal it.**

   So the emphasis is a PROP, not nested markup: `from` names the first word of
   the clause and the colour is re-applied to every word from there. It cannot
   be lost to a rewrite because it is applied after one, and it is stated once
   rather than living inside a string. */

export function SplitLines({
  children, className, style, as: As = "h1", once = true, emphasis,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  as?: "h1" | "h2" | "p";
  once?: boolean;
  /** ⛔ the clause that carries a colour, named by its first word and its
   *  colour — because `splitText` rewrites the container and would delete a
   *  nested `<span>` that carried it. */
  emphasis?: { from: string; colour: string };
}) {
  const ref = React.useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const theme = useMotionUITheme();
  const done = React.useRef(false);

  React.useEffect(() => {
    if (reduced || theme.minimal) return;
    if (once && done.current) return;
    const el = ref.current;
    if (!el) return;
    let cancelled = false;

    document.fonts.ready.then(() => {
      if (cancelled || !ref.current) return;
      done.current = true;
      const { words, lines } = splitText(ref.current);

      /* ⛔ ROUND 13 · D3 · THE LIVE DEFECT. The index's h1 rendered
         "a price, adeadline and a name … it closesonly when both sides"
         FOR DAYS, at 74px, on the first surface a stranger sees, and every
         gate in `walk` passed it.

         `splitText` emits `<span class="split-line">` as `inline-block`, and
         the spaces between words are ordinary text nodes INSIDE it. The LAST
         space on a wrapped line is therefore a TRAILING space inside an
         inline-block — and a trailing space inside an inline-block collapses
         to nothing. Every line boundary glued its last word to the next line's
         first word. `textContent` is character-for-character correct, so the
         only way to see it is `innerText`, which runs layout. That is now
         `walk` rule 21 and it fails on any heading where the two disagree.

         The fix is one line and it is the source's own: the text-animation
         guide's clipped-container form sets `line.style.display = "block"`.
         Taking the `display` and refusing the `overflow: hidden` — which this
         file already refuses, for the reason written above — gives every line
         its own block box, so nothing is a trailing inline space any more and
         `innerText` puts a newline where the line break actually is. */
      lines.forEach((line) => { line.style.display = "block"; });

      if (emphasis) {
        const at = words.findIndex((w) => w.textContent?.trim().toLowerCase() === emphasis.from.toLowerCase());
        if (at >= 0) for (let k = at; k < words.length; k++) words[k].style.color = emphasis.colour;
      }

      animate(
        words,
        { transform: [`translateY(${theme.travel.enter}px)`, "translateY(0px)"] },
        {
          delay: stagger(theme.stagger.tight),
          type: "spring",
          stiffness: theme.transitions.signature.stiffness,
          damping: theme.transitions.signature.damping,
        },
      );
    });

    return () => { cancelled = true; };
  }, [reduced, once, theme, emphasis]);

  return React.createElement(As, { ref, className, style }, children);
}
