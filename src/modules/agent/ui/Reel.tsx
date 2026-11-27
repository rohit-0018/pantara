"use client";
// A reel (user 2026-11-27, Kirill's review of the Studio's first screen: the templates' marquee with "some advanced animation", and bigger):
// cards on a belt that runs on its own without a seam, bent round a drum, so the card in the middle faces you and the ones toward the edges
// turn away and sink back. It eases to a stop under the pointer, while the reel is held (`paused`) and while a card holds the keyboard, that
// card gliding to the middle; the card under the pointer turns to face you and comes forward. A drag pulls the belt either way and lets go
// with its own speed before it settles back into its drift. Three copies of the cards ride the belt so it never shows an end: the middle copy
// is the real one, in the tab order and read out; the two round it are for the eye and the pointer (a press on one opens what the real card
// opens). It draws nothing while off screen, and for reduced motion it is a still row that scrolls.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./reel.css";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const TILT = 34; // degrees a card is turned at the reel's edge
const SINK = 560; // how far back a card sinks at that turn, through 1 - cos: the drum's curve
const LIFT = 34; // how far the card under the pointer comes forward (px; it also turns three quarters of the way to face you)

type Props<T> = {
  items: readonly T[];
  keyOf: (t: T) => string;
  /** one card; `ghost` marks a copy for the eye only, to keep out of the tab order (the reel hides it from a screen reader) */
  card: (t: T, ghost: boolean) => React.ReactNode;
  label: string;
  /** px a second: positive runs the belt leftward, negative rightward */
  speed?: number;
  /** held still, as under the pointer (the box above it is being typed in) */
  paused?: boolean;
  className?: string;
};

export function Reel<T>({ items, keyOf, card, label, speed = 32, paused = false, className = "" }: Props<T>) {
  const box = useRef<HTMLDivElement>(null);
  const belt = useRef<HTMLDivElement>(null);
  const held = useRef(paused); // read by the running loop, so a pause never restarts it
  useEffect(() => { held.current = paused; }, [paused]);
  const at = useRef<number | null>(null); // where the belt stood, kept when the reel is drawn afresh
  const [still, setStill] = useState(false);
  const [reps, setReps] = useState(1); // the cards repeated inside one copy, so a copy is never narrower than the reel
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setStill(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  const n = items.length * reps;

  useIso(() => {
    const el = box.current, track = belt.current;
    if (still || !el || !track || !n) return;
    const cells = [...track.children] as HTMLElement[];
    let cw = 0, sw = 0, mid: number[] = [];
    const measure = () => {
      cw = el.clientWidth;
      mid = cells.map((c) => c.offsetLeft + c.offsetWidth / 2);
      sw = cells[n] ? cells[n].offsetLeft - cells[0]!.offsetLeft : 0;
    };
    const short = () => sw > 0 && sw < cw;
    measure();
    if (!sw) return; // not laid out (a hidden parent): nothing to run
    if (short()) { setReps((r) => Math.ceil(cw / (sw / r))); return; }

    let off = at.current === null ? sw : sw + (((at.current % sw) + sw) % sw), v = speed, hover = false, focus: number | null = null, raf = 0, seen = true, last = performance.now();
    let drag: { id: number; x: number; from: number; moved: boolean; t: number; vx: number } | null = null;
    // the card under the pointer, found by the reel itself every frame (user 2026-11-27: the hover "not animating properly"): a browser
    // checks :hover only when the mouse moves, so on a belt gliding under a still pointer it stayed on a card that had slid away. The reel
    // marks the card it finds `data-hot` (the cards' hover look keys on it), and that card turns to face you and comes forward a little.
    let px = 0, py = 0, hot = -1;
    const lift = cells.map(() => 0);
    const shift = (by: number) => { off += by; if (drag) drag.from += by; }; // a copy's width either way: the same picture, so never seen
    const draw = () => {
      track.style.transform = `translate3d(${(-off).toFixed(2)}px,0,0)`;
      const half = cw / 2;
      for (let i = 0; i < cells.length; i++) {
        const a = Math.max(-1.5, Math.min(1.5, (mid[i]! - off - half) / half)) * TILT * (1 - 0.75 * lift[i]!);
        const z = -(1 - Math.cos((a * Math.PI) / 180)) * SINK + LIFT * lift[i]!;
        cells[i]!.style.transform = `translateZ(${z.toFixed(1)}px) rotateY(${a.toFixed(2)}deg)`;
      }
    };
    const mark = (i: number) => {
      if (i === hot) return;
      if (hot >= 0) delete cells[hot]!.dataset.hot;
      if (i >= 0) cells[i]!.dataset.hot = "";
      hot = i;
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // read before this frame's writes, so the hit test uses the frame already drawn and forces no extra layout
      if (hover && !drag) { const cell = document.elementFromPoint(px, py)?.closest<HTMLElement>(".reel-cell"); mark(cell ? cells.indexOf(cell) : -1); }
      if (!drag) {
        if (focus !== null) off += (focus - cw / 2 - off) * (1 - Math.exp(-dt * 9));
        else {
          const stop = hover || held.current;
          v += ((stop ? 0 : speed) - v) * (1 - Math.exp(-dt * (stop ? 9 : 1.6)));
          off += v * dt;
        }
      }
      if (focus === null) { if (off >= sw * 1.5) shift(-sw); else if (off < sw * 0.5) shift(sw); }
      const k = 1 - Math.exp(-dt * 11);
      for (let i = 0; i < lift.length; i++) lift[i]! += ((i === hot ? 1 : 0) - lift[i]!) * k;
      draw();
      raf = seen ? requestAnimationFrame(tick) : 0;
    };

    const enter = (e: PointerEvent) => { if (e.pointerType !== "touch") { hover = true; px = e.clientX; py = e.clientY; } };
    const leave = () => { hover = false; mark(-1); };
    const point = (e: PointerEvent) => { px = e.clientX; py = e.clientY; };
    const focusIn = (e: FocusEvent) => {
      const cell = (e.target as HTMLElement).closest<HTMLElement>(".reel-cell");
      const i = cell ? cells.indexOf(cell) : -1;
      if (i < 0) return;
      const want = mid[i]! - cw / 2;
      while (want - off > sw / 2) shift(sw);
      while (off - want > sw / 2) shift(-sw);
      focus = mid[i]!;
    };
    const focusOut = (e: FocusEvent) => { if (!el.contains(e.relatedTarget as Node | null)) { focus = null; v = 0; } };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || drag) return;
      drag = { id: e.pointerId, x: e.clientX, from: off, moved: false, t: performance.now(), vx: 0 };
    };
    const move = (e: PointerEvent) => {
      point(e);
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < 6) return;
        drag.moved = true;
        focus = null;
        mark(-1); // a drag holds no card
        el.setPointerCapture(e.pointerId);
        el.dataset.drag = "";
      }
      const now = performance.now(), next = drag.from - dx;
      drag.vx = drag.vx * 0.3 + ((next - off) / (Math.max(8, now - drag.t) / 1000)) * 0.7;
      off = next;
      drag.t = now;
    };
    const eat = (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); };
    const up = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.moved) {
        v = performance.now() - drag.t > 120 ? 0 : Math.max(-2400, Math.min(2400, drag.vx)); // a fling keeps its speed, a held stop does not
        delete el.dataset.drag;
        // the press that ends a drag opens nothing: its click, fired straight after, is swallowed, and the guard is gone before the next
        el.addEventListener("click", eat, true);
        setTimeout(() => el.removeEventListener("click", eat, true), 0);
      }
      drag = null;
    };

    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("focusin", focusIn);
    el.addEventListener("focusout", focusOut);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    const io = new IntersectionObserver(([en]) => {
      seen = !!en?.isIntersecting;
      if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    });
    io.observe(el);
    const ro = new ResizeObserver(() => { measure(); if (short()) setReps((r) => Math.ceil(cw / (sw / r))); else draw(); });
    ro.observe(el);
    draw(); // the first frame is already bent, before the page paints
    raf = requestAnimationFrame(tick);
    return () => {
      at.current = off;
      mark(-1);
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("focusin", focusIn);
      el.removeEventListener("focusout", focusOut);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("click", eat, true);
    };
  }, [still, n, speed, items]);

  const list = Array.from({ length: still ? 1 : reps }, () => items).flat();
  return (
    <div ref={box} role="group" aria-label={label} className={`reel${still ? " reel-still" : ""}${className ? ` ${className}` : ""}`}>
      <div ref={belt} className="reel-belt">
        {Array.from({ length: still ? 1 : 3 }, (_, copy) => list.map((t, i) => {
          const ghost = (!still && copy !== 1) || i >= items.length;
          return (
            <div key={`${copy}:${i}:${keyOf(t)}`} className="reel-cell" aria-hidden={ghost || undefined} style={{ "--i": i % items.length } as React.CSSProperties}>
              {card(t, ghost)}
            </div>
          );
        }))}
      </div>
    </div>
  );
}
