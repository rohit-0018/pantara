"use client";
// Motion for the new screens (2026-11-23: "no animations like we have in the Market"): marks that draw themselves and figures that count
// up as they come into view, the Market's own feel on cards that are mostly below the fold. Server and first paint show the finished
// figure and the whole chart; nothing here hides content: a part waits (reset, off screen) only once the browser has it, and under
// reduced motion nothing waits or moves. The marks' motions are classes in globals.css (§ Motion for the new screens), tuned in
// ./charts/chart-motion.css.
// The owner 2026-12-08, "animate all the charts and graphs properly": a chart plays when it is actually seen, so one already on screen
// waits while the split still covers the page (a full load's curtain until its halves have parted, a move between places through every
// phase), as PageMotion's own entrance does; otherwise it plays behind the halves and is over before anyone sees it.
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import "./charts/chart-motion.css";

const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The split still covers the page (the same test as PageMotion's). */
export const covered = () => {
  const full = document.querySelector(".sr-full");
  if (full && getComputedStyle(full).visibility !== "hidden") return true;
  return !!document.querySelector(".split-move[data-phase]");
};

/** Calls `onSeen` once, the first time `el` is on screen and the split has parted (a split that never parts lets go after 4.5s). Returns
 *  the clean-up; under reduced motion or without IntersectionObserver it does nothing and returns null, so the caller shows the end. */
export function whenSeen(el: Element, onSeen: () => void, margin = "0px 0px -8% 0px"): (() => void) | null {
  if (still() || typeof IntersectionObserver === "undefined") return null;
  let on = false, done = false, timer: ReturnType<typeof setTimeout> | undefined;
  const t0 = Date.now();
  const go = () => {
    clearTimeout(timer);
    if (done || !on) return;
    if (covered() && Date.now() - t0 < 4500) { timer = setTimeout(go, 50); return; }
    done = true; io.disconnect(); onSeen();
  };
  const io = new IntersectionObserver((es) => { on = es.some((e) => e.isIntersecting); go(); }, { rootMargin: margin });
  io.observe(el);
  return () => { done = true; io.disconnect(); clearTimeout(timer); };
}

/** "end" on the server, without script's help and under reduced motion (the finished chart); "wait" once the browser has it, before it
 *  paints, while it is off screen or covered; "go" once it is seen. A chart drawn from state uses this; marks drawn by class use Reveal. */
export type SeenPhase = "end" | "wait" | "go";
export function useSeen<T extends Element>(margin?: string) {
  const ref = useRef<T>(null);
  const [phase, setPhase] = useState<SeenPhase>("end");
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const stop = whenSeen(el, () => setPhase("go"), margin);
    if (!stop) return;
    setPhase("wait"); // set before the browser paints, so the end is never seen first
    return stop;
  }, [margin]);
  return [ref, phase] as const;
}

/** Inside a Reveal: a Reveal within it adds no second wait (its marks already play with the outer one). */
const InReveal = createContext(false);

/** A box whose marks (.draw-seg, .grow-x, .grow-y, .pop, .ring-draw, .line-draw, .rv-rise, .fade-in) wait while it is off screen or
 *  covered and play as it comes in. `replay`: a drawing whose parts carry their own mount motion (.arrive, .map-draw) holds every CSS
 *  animation inside it at its first frame while it waits and plays them from the start once seen, so they land in view, not under the split. */
export function Reveal({ children, className, style, as: Tag = "div", replay = false, ...aria }: { children: React.ReactNode; className?: string; style?: React.CSSProperties; as?: "div" | "span"; replay?: boolean; role?: string; "aria-label"?: string; "aria-hidden"?: boolean }) {
  const ref = useRef<HTMLDivElement & HTMLSpanElement>(null);
  const inner = useContext(InReveal);
  useEffect(() => {
    const el = ref.current;
    if (!el || inner) return;
    let held: Animation[] = [];
    // waiting is set from the browser, never the server, so a page without script shows every mark whole
    const stop = whenSeen(el, () => { el.dataset.reveal = "in"; for (const a of held) a.play(); held = []; });
    if (stop) {
      el.dataset.reveal = "wait";
      if (replay && typeof el.getAnimations === "function" && typeof CSSAnimation !== "undefined") {
        held = el.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation && a.effect?.getComputedTiming().iterations !== Infinity);
        for (const a of held) { a.pause(); a.currentTime = 0; }
      }
    }
    return () => { stop?.(); for (const a of held) a.play(); };
  }, [inner, replay]);
  return <InReveal.Provider value><Tag ref={ref} className={className} style={style} {...aria}>{children}</Tag></InReveal.Provider>;
}

const NUMBER = /^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/s;

/** "£25.5k", "29%", "Step 3", "8": the number in it counts up from nothing when it comes on screen; the words around it stay put. */
export function CountFigure({ text, ms = 900 }: { text: string; ms?: number }) {
  const [s, set] = useState({ text, shown: text });
  if (s.text !== text) set({ text, shown: text }); // a new figure from the server shows as it is (React's state-from-props pattern)
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const m = NUMBER.exec(text);
    if (!el || !m) return;
    let raf = 0, end: ReturnType<typeof setTimeout> | undefined;
    const digits = m[2]!; const target = Number(digits.replace(/,/g, ""));
    const dp = digits.includes(".") ? digits.split(".")[1]!.length : 0;
    const fmt = (v: number) => (digits.includes(",") ? v.toLocaleString("en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp }) : v.toFixed(dp));
    const finish = () => { if (document.hidden) { cancelAnimationFrame(raf); set((x) => ({ ...x, shown: text })); } };
    const stop = whenSeen(el, () => {
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - t0) / ms);
        set((x) => ({ ...x, shown: t < 1 ? `${m[1]}${fmt(target * (1 - (1 - t) ** 3))}${m[3]}` : text }));
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      // a hidden tab stops frames, which would leave the count part-way: finish it at once
      document.addEventListener("visibilitychange", finish, { once: true });
      // and whatever else holds the frames back, the figure is its own number once the count's time is up, never stuck at 0 (tester 2026-12-12)
      end = setTimeout(() => { cancelAnimationFrame(raf); set((x) => ({ ...x, shown: text })); }, ms + 250);
    }, "0px");
    // it waits at nothing, set before the browser paints: one on screen under the split starts from nothing as the halves part, not from
    // its full figure dropping to nothing
    if (stop) set((x) => ({ ...x, shown: `${m[1]}${fmt(0)}${m[3]}` }));
    return () => { stop?.(); cancelAnimationFrame(raf); clearTimeout(end); document.removeEventListener("visibilitychange", finish); };
  }, [text, ms]);
  return <span ref={ref} className="tabular-nums">{s.shown}</span>;
}

/** A number that counts from nothing to `value` once `go` turns true (the chart it belongs to is seen); `value` itself on the server,
 *  before and under reduced motion. For figures drawn inside a chart that already has its own `useSeen`. */
export function useCountTo(value: number, phase: SeenPhase, ms = 900) {
  const [t, setT] = useState(1);
  useLayoutEffect(() => {
    if (phase === "end") { setT(1); return; } // eslint-disable-line react-hooks/set-state-in-effect -- follows the phase
    if (phase === "wait") { setT(0); return; } // before paint
    let raf = 0; const t0 = performance.now();
    const tick = (now: number) => { const k = Math.min(1, (now - t0) / ms); setT(1 - (1 - k) ** 3); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    const done = () => { if (document.hidden) { cancelAnimationFrame(raf); setT(1); } };
    document.addEventListener("visibilitychange", done);
    const end = setTimeout(() => { cancelAnimationFrame(raf); setT(1); }, ms + 250); // never left part-way (tester 2026-12-12)
    return () => { cancelAnimationFrame(raf); clearTimeout(end); document.removeEventListener("visibilitychange", done); };
  }, [phase, ms]);
  return value * t;
}
