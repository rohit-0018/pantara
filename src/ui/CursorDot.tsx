"use client";
// The house cursor (client recording 2026-11-27): a persimmon dot that trails the pointer and opens into a ring over anything pressable.
// Mouse only and not under reduced motion; the system cursor stays, so nothing about pointing changes.
import { useEffect, useRef } from "react";

const PRESSABLE = "a[href], button:not(:disabled), [role='button'], [role='tab'], [role='option'], [role='switch'], summary, label, select, input:not([type='hidden']), textarea";
const EASE = 0.22; // how far the dot closes on the pointer each frame

export function CursorDot() {
  const dot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = dot.current;
    if (!el || !matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = -100, y = -100, tx = -100, ty = -100, raf = 0;
    const tick = () => {
      x += (tx - x) * EASE; y += (ty - y) * EASE;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(tick) : 0; // rests when caught up
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX; ty = e.clientY;
      el.dataset.on = "1";
      el.dataset.over = (e.target as Element | null)?.closest?.(PRESSABLE) ? "1" : "";
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const leave = () => { el.dataset.on = ""; };
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => { removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={dot} aria-hidden className="cd"><span className="cd-dot" /><span className="cd-ring" /></div>;
}
