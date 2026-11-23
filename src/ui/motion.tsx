"use client";
// Motion for the new screens (2026-11-23: "no animations like we have in the Market"): marks that draw themselves and figures that count
// up as they come into view, the Market's own feel on cards that are mostly below the fold. Server and first paint show the finished
// figure and the whole chart; nothing here hides content: a part waits (reset, off screen) only once the browser has it, and under
// reduced motion nothing waits or moves. The marks' motions are classes in globals.css (§ Motion for the new screens).
import { useEffect, useRef, useState } from "react";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Calls `onSeen` once, the first time the element is on screen. */
function useOnScreen<T extends HTMLElement>(onSeen: () => void) {
  const ref = useRef<T>(null);
  const seen = useRef(onSeen);
  useEffect(() => { seen.current = onSeen; });
  useEffect(() => {
    const el = ref.current;
    if (!el || still() || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { seen.current(); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

/** A box whose marks (.draw-seg, .grow-x, .grow-y, .pop, .ring-draw, .line-draw) wait while it is off screen and play as it comes in. */
export function Reveal({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || still() || typeof IntersectionObserver === "undefined") return;
    // waiting is set from the browser, never the server, so a page without script shows every mark whole
    el.dataset.reveal = "wait";
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { el.dataset.reveal = "in"; io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={className} style={style}>{children}</div>;
}

const NUMBER = /^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/s;

/** "£25.5k", "29%", "Step 3", "8": the number in it counts up from nothing when it comes on screen; the words around it stay put. */
export function CountFigure({ text, ms = 900 }: { text: string; ms?: number }) {
  const [s, set] = useState({ text, shown: text });
  if (s.text !== text) set({ text, shown: text }); // a new figure from the server shows as it is (React's state-from-props pattern)
  const ref = useOnScreen<HTMLSpanElement>(() => {
    const m = NUMBER.exec(text);
    if (!m) return;
    const digits = m[2]!; const target = Number(digits.replace(/,/g, ""));
    const dp = digits.includes(".") ? digits.split(".")[1]!.length : 0;
    const fmt = (v: number) => (digits.includes(",") ? v.toLocaleString("en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp }) : v.toFixed(dp));
    const t0 = performance.now(); let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      set((x) => ({ ...x, shown: t < 1 ? `${m[1]}${fmt(target * (1 - (1 - t) ** 3))}${m[3]}` : text }));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // a hidden tab stops frames, which would leave the count part-way: finish it at once
    document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(raf); set((x) => ({ ...x, shown: text })); } }, { once: true });
  });
  return <span ref={ref} className="tabular-nums">{s.shown}</span>;
}
