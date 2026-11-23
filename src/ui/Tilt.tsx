"use client";
import { useEffect, useRef } from "react";

/** A hero tile that leans toward the pointer, 3deg at most; still on touch and for reduced motion (user 2026-11-16). */
export function Tilt({ children, className = "", max = 3 }: { children: React.ReactNode; className?: string; max?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const lean = (x: number, y: number) => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => { const el = box.current; if (!el) return; el.style.transform = x || y ? `perspective(900px) rotateX(${y}deg) rotateY(${x}deg)` : ""; el.style.willChange = x || y ? "transform" : ""; });
  };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    lean(((e.clientX - r.left) / r.width - 0.5) * 2 * max, -((e.clientY - r.top) / r.height - 0.5) * 2 * max);
  };
  return <div ref={box} onPointerMove={move} onPointerLeave={() => lean(0, 0)} className={`transition-transform duration-200 ease-out ${className}`}>{children}</div>;
}
