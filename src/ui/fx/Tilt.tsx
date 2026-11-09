"use client";
import { useRef } from "react";

/** A surface that leans toward the pointer in 3D and carries a light (--px/--py) for a sheen; flat under reduced motion. */
export function Tilt({ children, className, max = 8, style }: { children: React.ReactNode; className?: string; max?: number; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const box = useRef<DOMRect | null>(null);
  const frame = useRef(0);
  const enter = () => { box.current = ref.current?.getBoundingClientRect() ?? null; };
  const move = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || frame.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { clientX, clientY } = e;
    // one layout read on enter and one write per frame, so a busy pointer never forces a reflow per event
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const el = ref.current, r = box.current ?? el?.getBoundingClientRect();
      if (!el || !r) return;
      const x = (clientX - r.left) / r.width, y = (clientY - r.top) / r.height;
      el.style.setProperty("--rx", `${((0.5 - y) * max).toFixed(2)}deg`); el.style.setProperty("--ry", `${((x - 0.5) * max).toFixed(2)}deg`);
      el.style.setProperty("--px", `${(x * 100).toFixed(1)}%`); el.style.setProperty("--py", `${(y * 100).toFixed(1)}%`);
    });
  };
  const leave = () => {
    cancelAnimationFrame(frame.current); frame.current = 0; box.current = null;
    const el = ref.current; if (!el) return; el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
  };
  return <div ref={ref} onPointerEnter={enter} onPointerMove={move} onPointerLeave={leave} className={`fx-tilt ${className ?? ""}`} style={style}>{children}</div>;
}
