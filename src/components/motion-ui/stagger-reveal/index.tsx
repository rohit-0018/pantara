"use client";
import { animate } from "motion";
import { splitText } from "motion-plus";
import { createElement, useLayoutEffect, useRef, type ReactElement, type ReactNode, type Ref } from "react";
import { useMotionUITheme, useMotionUITransition } from "../ui-theme";

/* ─── MOTION UI · STAGGER REVEAL ─────────────────────────────────────────────

   SOURCE: Motion UI's `stagger-reveal` component, taken from
   motion://ui/react/hero-editorial-stagger. A headline is split into LINES with
   Motion+'s `splitText`, each line rises out of a 0.4em offset with a blur
   coming off, and the followers beneath it stagger in behind. All timing is
   resolved from the theme by name, so `motion.theme.ts` governs it.

   ⛔ ONE THING IS CHANGED, AND IT IS THIS PRODUCT'S FIRST RULE.

   The original hides the whole container — `container.style.visibility =
   "hidden"` — until `document.fonts.ready` resolves, then reveals it. That is a
   surface incomplete at rest: the served HTML carries the headline and the copy,
   and for the length of a font load a visitor is shown nothing. A slow network,
   a failed font, a disabled bundle, a print, a full-page screenshot, a crawler:
   every one of those gets an empty hero. It is precisely the fault that made
   this project measure its own landing page twice.

   So the container is NEVER hidden. The text is visible from the first paint,
   in the server's markup, and the split-and-animate runs on top of it when and
   if it can. `splitText` is called after fonts resolve — the reason the original
   waits, because splitting before metrics settle produces wrong line breaks —
   and if the wait or the split fails, the untouched paragraph is still there
   and still correct. The entrance is an enhancement of a readable page, which
   is the only kind this product ships.

   Styling: every Tailwind utility from the original is dropped. Callers pass
   their own class or style; this file decides timing and structure only.     */

const LINE_CLASS = "motion-ui-stagger-line";
const WORD_CLASS = "motion-ui-stagger-word";
const HEADLINE_ATTR = "data-stagger-headline";
const ITEM_ATTR = "data-stagger-item";
const RISE_FROM = "translateY(0.4em)";
const RISE_TO = "translateY(0em)";
const BLUR_FROM = "blur(4px)";
const BLUR_TO = "blur(0px)";

export function useStaggerReveal() {
  const ref = useRef<HTMLElement | null>(null);
  const theme = useMotionUITheme();
  const { motionMode } = theme;

  const gentle = useMotionUITransition("gentle");
  const ui = useMotionUITransition("ui");
  const gentleRef = useRef(gentle);
  const uiRef = useRef(ui);
  const themeRef = useRef(theme);
  gentleRef.current = gentle;
  uiRef.current = ui;
  themeRef.current = theme;

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container) return;
    const headlineEl = container.querySelector<HTMLElement>(`[${HEADLINE_ATTR}]`);
    if (!headlineEl) return;
    if (motionMode === "off") return;

    const animations: Array<ReturnType<typeof animate>> = [];
    let cancelled = false;

    (async () => {
      try {
        /* Wait for metrics, because splitting before the face lands gives the
           wrong line breaks. Nothing is hidden while we wait. */
        await document.fonts?.ready;
        if (cancelled || ref.current !== container) return;

        const original = headlineEl.getAttribute("aria-label") ?? headlineEl.textContent ?? "";
        headlineEl.textContent = original;

        const { lines } = splitText(headlineEl, { lineClass: LINE_CLASS, wordClass: WORD_CLASS });
        lines.forEach((line) => {
          line.style.display = "block";
          line.querySelectorAll<HTMLElement>(`.${WORD_CLASS}`).forEach((w) => { w.style.display = "inline-block"; });
        });

        const followers = Array.from(container.querySelectorAll<HTMLElement>(`[${ITEM_ATTR}]`));
        const gentleT = gentleRef.current;
        const uiT = uiRef.current;
        const tokens = themeRef.current;
        const calm = motionMode === "calm";
        const travel = calm ? 0 : tokens.travel.enter;
        const beat = calm ? 0 : tokens.stagger.base;
        const lineStagger = calm ? 0 : tokens.stagger.relaxed;

        let delay = 0;
        const gentleOpacity = { ...gentleT.opacity, ease: "easeIn" as const };
        const followerDuration = uiT.duration * 1.25;
        const followerT = { ...uiT, stiffness: uiT.stiffness / 1.25 ** 2, damping: uiT.damping / 1.25, duration: followerDuration };
        const followerOpacity = { ...uiT.opacity, duration: followerDuration, ease: "easeIn" as const };

        lines.forEach((line) => {
          animations.push(animate(
            line,
            calm
              ? { opacity: [0, 1] }
              : { opacity: [0, 1], transform: [RISE_FROM, RISE_TO], filter: [BLUR_FROM, BLUR_TO] },
            { ...gentleT, delay, opacity: gentleOpacity },
          ));
          delay += lineStagger;
        });
        if (!calm && lines.length > 0) delay += lineStagger * 2;

        followers.forEach((el) => {
          animations.push(animate(
            el,
            calm
              ? { opacity: [0, 1] }
              : { opacity: [0, 1], transform: [`translateY(${travel}px)`, "translateY(0px)"], filter: [BLUR_FROM, BLUR_TO] },
            { ...followerT, delay, opacity: followerOpacity },
          ));
          delay += beat;
        });
      } catch {
        /* The untouched markup is the recovery path, and it was never hidden. */
      }
    })();

    return () => { cancelled = true; animations.forEach((a) => a.stop()); };
  }, [motionMode]);

  return { ref };
}

export type StaggerRevealTag = "div" | "section" | "header" | "article";

export function StaggerReveal({ children, as = "div", className, style, id }: {
  children: ReactNode; as?: StaggerRevealTag; className?: string; style?: React.CSSProperties; id?: string;
}): ReactElement {
  const { ref } = useStaggerReveal();
  return createElement(as, { ref: ref as Ref<HTMLElement>, id, className, style }, children);
}

export function StaggerRevealHeadline({ children, as = "h1", ariaLabel, className, style, id }: {
  children: string; as?: "h1" | "h2" | "h3"; ariaLabel?: string; className?: string; style?: React.CSSProperties; id?: string;
}): ReactElement {
  return createElement(as, { id, className, style, "aria-label": ariaLabel ?? children, [HEADLINE_ATTR]: "" }, children);
}

export function StaggerRevealItem({ children, as = "div", className, style, id }: {
  children: ReactNode; as?: "div" | "p" | "span" | "ul" | "section" | "figure"; className?: string; style?: React.CSSProperties; id?: string;
}): ReactElement {
  return createElement(as, { id, className, style, [ITEM_ATTR]: "" }, children);
}
