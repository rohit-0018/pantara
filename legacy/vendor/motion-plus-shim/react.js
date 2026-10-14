import * as React from "react";
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "motion/react";

/* ────────────────────────────────────────────────────────────────────────────
   AnimateNumber — springs a numeric child to its value and formats it.
   Props: children (number), format (Intl.NumberFormatOptions), locales, transition
   ──────────────────────────────────────────────────────────────────────────── */
export function AnimateNumber({ children, format, locales = "en-GB", transition, className, style, as = "span" }) {
  const target = Number(children) || 0;
  const reduced = useReducedMotion();
  const instant = reduced || (transition && transition.duration === 0);
  const mv = useMotionValue(target);
  const spring = useSpring(mv, instant ? { duration: 0 } : {
    stiffness: transition?.stiffness ?? 160, damping: transition?.damping ?? 24, mass: transition?.mass ?? 1,
  });
  const fmt = React.useMemo(() => new Intl.NumberFormat(locales, format ?? {}), [locales, JSON.stringify(format ?? {})]);
  const [text, setText] = React.useState(() => fmt.format(target));
  React.useEffect(() => { mv.set(target); if (instant) setText(fmt.format(target)); }, [target, mv, instant, fmt]);
  React.useEffect(() => spring.on("change", (v) => setText(fmt.format(v))), [spring, fmt]);
  return React.createElement(as, { className, style }, text);
}

/* ────────────────────────────────────────────────────────────────────────────
   Ticker — continuous horizontal marquee. velocity px/s, hoverFactor slows on
   hover, gap px between items, fade px edge mask. Items are duplicated until
   the track is at least twice the container width, then translated in a loop.
   ──────────────────────────────────────────────────────────────────────────── */
export function Ticker({ items = [], velocity = 20, hoverFactor = 1, gap = 0, fade = 0, style, className, direction = "left" }) {
  const box = React.useRef(null);
  const track = React.useRef(null);
  const [copies, setCopies] = React.useState(2);
  const reduced = useReducedMotion();
  const hover = React.useRef(false);

  React.useLayoutEffect(() => {
    const b = box.current, t = track.current;
    if (!b || !t) return;
    const one = t.scrollWidth / copies;
    if (one > 0) {
      const need = Math.max(2, Math.ceil((b.clientWidth * 2) / one) + 1);
      if (need !== copies) setCopies(need);
    }
  }, [items, copies]);

  React.useEffect(() => {
    if (reduced || velocity === 0) return;
    const t = track.current; if (!t) return;
    let x = 0, last = performance.now(), raf = 0;
    const step = (now) => {
      const dt = (now - last) / 1000; last = now;
      const one = t.scrollWidth / copies;
      const v = velocity * (hover.current ? hoverFactor : 1) * (direction === "left" ? 1 : -1);
      x -= v * dt;
      if (one > 0) { if (x <= -one) x += one; if (x > 0) x -= one; }
      t.style.transform = `translate3d(${x}px,0,0)`;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [velocity, hoverFactor, copies, reduced, direction]);

  const mask = fade > 0 ? `linear-gradient(to right, transparent 0, black ${fade}px, black calc(100% - ${fade}px), transparent 100%)` : undefined;
  const children = [];
  for (let c = 0; c < copies; c++) {
    items.forEach((it, i) => children.push(React.createElement("div", { key: `${c}-${i}`, style: { flex: "none", marginRight: gap }, "aria-hidden": c > 0 || undefined }, it)));
  }
  return React.createElement("div", {
    ref: box, className,
    style: { overflow: "hidden", width: "100%", maskImage: mask, WebkitMaskImage: mask, ...style },
    onPointerEnter: () => { hover.current = true; }, onPointerLeave: () => { hover.current = false; },
  }, React.createElement("div", { ref: track, style: { display: "flex", alignItems: style?.alignItems ?? "stretch", width: "max-content", willChange: "transform" } }, children));
}

/* useTickerItem — inside a Carousel/Ticker item: offset from the track centre as a MotionValue. */
const TickerItemCtx = React.createContext(null);
export function useTickerItem() {
  const ctx = React.useContext(TickerItemCtx);
  const fallback = useMotionValue(0);
  const offset = ctx?.offset ?? fallback;
  return { offset, props: { style: {} } };
}

/* ────────────────────────────────────────────────────────────────────────────
   ScrambleText — on `active`, cycles random characters toward the real text.
   ──────────────────────────────────────────────────────────────────────────── */
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789£$#%&";
export function ScrambleText({ children, active = false, duration = 0.5, interval = 0.03, chars, as = "span", style, className }) {
  const final = String(children ?? "");
  const [text, setText] = React.useState(final);
  React.useEffect(() => {
    if (!active) { setText(final); return; }
    const pool = chars && chars.length ? chars : GLYPHS;
    const start = performance.now(); let raf = 0, lastTick = 0;
    const step = (now) => {
      const p = Math.min(1, (now - start) / (duration * 1000));
      if (now - lastTick >= interval * 1000) {
        lastTick = now;
        const settled = Math.floor(p * final.length);
        let out = final.slice(0, settled);
        for (let i = settled; i < final.length; i++) out += final[i] === " " ? " " : pool[Math.floor(Math.random() * pool.length)];
        setText(out);
      }
      if (p < 1) raf = requestAnimationFrame(step); else setText(final);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, final, duration, interval, chars]);
  return React.createElement(as, { style, className, "aria-label": final }, text);
}

/* ────────────────────────────────────────────────────────────────────────────
   Typewriter — types its string when `play`. speed: "slow"|"normal"|"fast"|ms.
   ──────────────────────────────────────────────────────────────────────────── */
export function Typewriter({ children, play = true, speed = "normal", variance = "none", cursorBlinkRepeat = 2, as = "span", style, className }) {
  const full = String(children ?? "");
  const reduced = useReducedMotion();
  const base = typeof speed === "number" ? speed : speed === "fast" ? 28 : speed === "slow" ? 90 : 50;
  const [n, setN] = React.useState(reduced || !play ? (play ? full.length : 0) : 0);
  const [blink, setBlink] = React.useState(false);
  React.useEffect(() => {
    if (!play) return;
    if (reduced) { setN(full.length); return; }
    let i = 0, t = 0, alive = true;
    const tick = () => {
      if (!alive) return;
      i++; setN(i);
      if (i < full.length) {
        const jitter = variance === "natural" ? (Math.random() * 0.8 + 0.6) : 1;
        t = setTimeout(tick, base * jitter);
      } else {
        setBlink(true); setTimeout(() => alive && setBlink(false), cursorBlinkRepeat * 1000);
      }
    };
    t = setTimeout(tick, base);
    return () => { alive = false; clearTimeout(t); };
  }, [play, full, base, variance, reduced, cursorBlinkRepeat]);
  return React.createElement(as, { style, className, "aria-label": full },
    full.slice(0, n),
    blink ? React.createElement("span", { "aria-hidden": true, style: { animation: "mp-blink 1s steps(2) infinite" } }, "|") : null,
    React.createElement("style", null, "@keyframes mp-blink{50%{opacity:0}}"));
}

/* ────────────────────────────────────────────────────────────────────────────
   usePointerPosition — MotionValues for the viewport pointer x/y.
   ──────────────────────────────────────────────────────────────────────────── */
export function usePointerPosition() {
  const x = useMotionValue(0), y = useMotionValue(0);
  React.useEffect(() => {
    const on = (e) => { x.set(e.clientX); y.set(e.clientY); };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, [x, y]);
  return { x, y };
}

/* useMagneticPull(ref, strength) — x/y MotionValues that pull the element toward the pointer when near it. */
export function useMagneticPull(ref, strength = 0.3, radius = 120) {
  const x = useMotionValue(0), y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 300, damping: 24 }), sy = useSpring(y, { stiffness: 300, damping: 24 });
  React.useEffect(() => {
    const on = (e) => {
      const el = ref.current; if (!el) return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = e.clientX - cx, dy = e.clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d < radius) { x.set(dx * strength); y.set(dy * strength); } else { x.set(0); y.set(0); }
    };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, [ref, strength, radius, x, y]);
  return { x: sx, y: sy };
}

/* ────────────────────────────────────────────────────────────────────────────
   Carousel — scroll-snap horizontal track with paging API via context.
   ──────────────────────────────────────────────────────────────────────────── */
const CarouselCtx = React.createContext(null);
export function Carousel({ items = [], children, gap = 0, fade = 0, className, style, itemSize, safeMargin = 0 }) {
  const ref = React.useRef(null);
  const [ends, setEnds] = React.useState({ prev: false, next: true });
  const measure = React.useCallback(() => {
    const el = ref.current; if (!el) return;
    setEnds({ prev: el.scrollLeft > 2, next: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
  }, []);
  React.useEffect(() => { measure(); const el = ref.current; if (!el) return; el.addEventListener("scroll", measure, { passive: true }); window.addEventListener("resize", measure); return () => { el.removeEventListener("scroll", measure); window.removeEventListener("resize", measure); }; }, [measure, items.length]);
  const page = React.useCallback((dir) => { const el = ref.current; if (!el) return; el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" }); }, []);
  const api = React.useMemo(() => ({ nextPage: () => page(1), prevPage: () => page(-1), isNextActive: ends.next, isPrevActive: ends.prev }), [page, ends.next, ends.prev]);
  const mask = fade > 0 ? `linear-gradient(to right, transparent 0, black ${fade}px, black calc(100% - ${fade}px), transparent 100%)` : undefined;
  return React.createElement(CarouselCtx.Provider, { value: api },
    React.createElement("div", { ref, className, style: { display: "flex", gap, overflowX: "auto", scrollSnapType: "x mandatory", scrollbarWidth: "none", WebkitOverflowScrolling: "touch", maskImage: mask, WebkitMaskImage: mask, paddingInline: safeMargin ? Math.min(safeMargin, 24) : undefined, ...style } },
      items.map((it, i) => React.createElement(CarouselItem, { key: it?.key ?? i, track: ref }, it))),
    children);
}
function CarouselItem({ children, track }) {
  const el = React.useRef(null);
  const offset = useMotionValue(0);
  React.useEffect(() => {
    const t = track.current, me = el.current; if (!t || !me) return;
    const upd = () => { const tr = t.getBoundingClientRect(), mr = me.getBoundingClientRect(); offset.set((mr.left + mr.width / 2) - (tr.left + tr.width / 2)); };
    upd(); t.addEventListener("scroll", upd, { passive: true }); window.addEventListener("resize", upd);
    return () => { t.removeEventListener("scroll", upd); window.removeEventListener("resize", upd); };
  }, [track, offset]);
  return React.createElement(TickerItemCtx.Provider, { value: { offset } },
    React.createElement("div", { ref: el, style: { flex: "none", scrollSnapAlign: "center" } }, children));
}
export function useCarousel() {
  const api = React.useContext(CarouselCtx);
  if (!api) throw new Error("useCarousel must be used within a Carousel component");
  return api;
}

/* ────────────────────────────────────────────────────────────────────────────
   Cursor / useCursorState — a spring-following reticule beside the system
   pointer; `zone` is the data-cursor-zone of the element under the pointer.
   ──────────────────────────────────────────────────────────────────────────── */
const CursorCtx = React.createContext({ zone: null });
export function useCursorState() {
  const [zone, setZone] = React.useState(null);
  React.useEffect(() => {
    const on = (e) => { const z = e.target?.closest?.("[data-cursor-zone]"); setZone(z ? z.getAttribute("data-cursor-zone") : null); };
    window.addEventListener("pointerover", on, { passive: true });
    return () => window.removeEventListener("pointerover", on);
  }, []);
  return { zone };
}
export function Cursor({ children, follow = true, spring = { stiffness: 420, damping: 32 }, className, style, magnetic }) {
  const reduced = useReducedMotion();
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const sx = useSpring(x, spring), sy = useSpring(y, spring);
  const [fine, setFine] = React.useState(false);
  React.useEffect(() => {
    setFine(window.matchMedia("(pointer: fine)").matches);
    const on = (e) => { x.set(e.clientX); y.set(e.clientY); };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, [x, y]);
  if (!fine || reduced) return null;
  return React.createElement(motion.div, {
    className, "aria-hidden": true,
    style: { position: "fixed", left: 0, top: 0, x: sx, y: sy, translateX: "-50%", translateY: "-50%", pointerEvents: "none", zIndex: 9999, ...style },
  }, children);
}
