"use client";
// The mark's four squares in the app's shared moments (Kirill 2026-12-08: "for the logo, the hints of the brand should be everywhere"). Drawn
// off its ink-violet tile so it sits on any card in either theme: the persimmon square (asked), the green one (done), two faint ones. Each
// moment changes one square: nothing here yet leaves the green slot an outline; a page that is not there or failed knocks the green square
// out of its slot; a confirmation ticks it; a refusal locks it. It plays once, briefly (about half a second), when it is on screen and the
// split has parted; under reduced motion or without script it is drawn still, as it ends.
import { useLayoutEffect, useRef } from "react";

export type BrandMoment = "empty" | "lost" | "tick" | "locked";

const CELL = 10, STEP = 12, R = 3;
const AT = [[0, 0], [STEP, 0], [0, STEP], [STEP, STEP]] as const;
const ASK = "var(--color-brand)", DONE = "var(--color-verified)", INK = "var(--color-ink)", RULE = "var(--color-ink-4)";
const SPRING = "cubic-bezier(0.16, 1, 0.3, 1)", TIP = "cubic-bezier(0.34, 1.4, 0.64, 1)";
/** The knocked square's resting place: out of its slot, tipped. */
const KNOCKED = "translate(5px, 6px) rotate(24deg)";
const BOX: Record<BrandMoment, string> = { empty: "-1 -1 24 24", tick: "-1 -1 24 24", locked: "-1 -1 24 24", lost: "-3 -3 32 32" };

/** A cell's own group, so it can move about its centre. */
const pivot: React.CSSProperties = { transformBox: "fill-box", transformOrigin: "center" };

export function BrandMark({ moment, size = 40, className }: { moment: BrandMoment; size?: number; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useOnce(ref, moment);
  const [a, b, c, d] = AT.map(([x, y]) => ({ x, y, width: CELL, height: CELL, rx: R }));
  const slot = <rect {...d!} fill="none" stroke={RULE} strokeWidth={1.4} pathLength={1} strokeDasharray="1 0" data-draw="" />;
  return (
    <svg ref={ref} width={size} height={size} viewBox={BOX[moment]} aria-hidden className={className} shapeRendering="geometricPrecision" style={{ display: "block", flex: "0 0 auto", overflow: "visible" }}>
      <g data-cell="0" style={pivot}><rect {...a!} fill={ASK} /></g>
      <g data-cell="1" style={pivot}><rect {...b!} fill={INK} fillOpacity={0.16} /></g>
      <g data-cell="2" style={pivot}><rect {...c!} fill={INK} fillOpacity={0.16} /></g>
      {moment === "empty" && slot}
      {moment === "lost" && <>
        {slot}
        <g data-knock="" style={{ ...pivot, transform: KNOCKED }}><rect {...d!} fill={DONE} /></g>
      </>}
      {moment === "tick" && <g data-cell="3" style={pivot}>
        <rect {...d!} fill={DONE} />
        <path d="M14.4 17.2l1.9 1.9 3.4-3.8" fill="none" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 0" data-draw="" />
      </g>}
      {moment === "locked" && <g data-shake="" style={pivot}>
        <rect {...d!} fill="none" stroke={RULE} strokeWidth={1.4} />
        <path d="M15 16.2v-1.4a2 2 0 0 1 4 0v1.4" fill="none" stroke="var(--color-ink-3)" strokeWidth={1.4} strokeLinecap="round" />
        <rect x={14} y={16} width={6} height={4.4} rx={1.2} fill="var(--color-ink-3)" />
      </g>}
    </svg>
  );
}

/** Each moment's move, as Web Animations on the drawn SVG (no class or attribute is written, so the markup stays as the server drew it). */
function moves(svg: SVGSVGElement, moment: BrandMoment): Animation[] {
  const out: Animation[] = [];
  const play = (el: Element | null, frames: Keyframe[], duration: number, delay = 0, easing = SPRING) => {
    if (el) out.push(el.animate(frames, { duration, delay, easing, fill: "both" }));
  };
  const quick = moment === "tick" || moment === "locked"; // the small ones: a shorter settle
  svg.querySelectorAll("[data-cell]").forEach((g, i) => play(g, [{ opacity: 0, transform: "translateY(-4px) scale(0.55)" }, { opacity: 1, transform: "none" }], quick ? 300 : 420, i * (quick ? 45 : 70)));
  const settled = quick ? 160 : 210;
  svg.querySelectorAll("[data-draw]").forEach((p) => play(p, [{ strokeDasharray: "0 1" }, { strokeDasharray: "1 0" }], 340, settled + (quick ? 80 : 60), "cubic-bezier(0.65, 0, 0.35, 1)"));
  play(svg.querySelector("[data-knock]"), [{ transform: "none" }, { transform: "none", offset: 0.25 }, { transform: KNOCKED }], 520, 160, TIP);
  play(svg.querySelector("[data-shake]"), [{ opacity: 0, transform: "scale(0.55)" }, { opacity: 1, transform: "none", offset: 0.4 }, { transform: "translateX(-1.4px)", offset: 0.6 }, { transform: "translateX(1.2px)", offset: 0.8 }, { transform: "none" }], 520, settled);
  return out;
}

const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** The split still covers the page (as ui/PageMotion reads it): the first visit's until it has parted, or a move between places. */
export const splitCovers = () => {
  const full = document.querySelector(".sr-full");
  if (full && getComputedStyle(full).visibility !== "hidden") return true;
  return !!document.querySelector(".split-move[data-phase]");
};

/**
 * Plays `build`'s animations once: held on their first frame from before the first paint, then run when the element is on screen and the
 * split has parted (a split that never parts lets go after 4.5s). Nothing runs under reduced motion; every animation lets go when it ends,
 * so the element rests exactly as drawn.
 */
export function usePlayOnce<E extends Element>(ref: React.RefObject<E | null>, build: (el: E) => Animation[], key: unknown) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || still() || typeof el.animate !== "function") return;
    const all = build(el);
    if (!all.length) return;
    for (const a of all) { a.pause(); a.currentTime = 0; a.onfinish = () => a.cancel(); }
    let seen = false, open = !splitCovers(), done = false;
    const go = () => { if (done || !seen || !open) return; done = true; for (const a of all) a.play(); };
    const io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { seen = true; io?.disconnect(); go(); } }) : null;
    if (io) io.observe(el); else seen = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!open) {
      const t0 = Date.now();
      const tick = () => { if (!splitCovers() || Date.now() - t0 > 4500) { open = true; go(); } else timer = setTimeout(tick, 40); };
      tick();
    } else go();
    return () => { io?.disconnect(); clearTimeout(timer); for (const a of all) a.cancel(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `build` is a module function per call site; `key` says when to play again
  }, [ref, key]);
}

function useOnce(ref: React.RefObject<SVGSVGElement | null>, moment: BrandMoment) {
  usePlayOnce(ref, (svg) => moves(svg, moment), moment);
}
