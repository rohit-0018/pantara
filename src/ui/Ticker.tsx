"use client";
// Rotating examples of what the Studio can do (client call 2026-11-07, P6/P7); still on the first under reduced motion.
import { useEffect, useState } from "react";
import { STUDIO_CAN } from "./studioCan";

export { STUDIO_CAN };
export function useTicker(items: readonly string[], ms = 3600, paused = false): string {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (paused || items.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % items.length), ms);
    return () => clearInterval(t);
  }, [items.length, ms, paused]);
  return items[i % Math.max(1, items.length)] ?? "";
}

/** With `onPick` the example is a button that hands its words over; hovering or focusing it holds it still (WCAG 2.2.2). */
export function Ticker({ items = STUDIO_CAN, ms, className, onPick }: { items?: readonly string[]; ms?: number; className?: string; onPick?: (text: string) => void }) {
  const [held, setHeld] = useState(false);
  const text = useTicker(items, ms, held);
  if (!onPick) return <span key={text} className={`ticker-in inline-block ${className ?? ""}`}>{text}</span>;
  return (
    <button type="button" onClick={() => onPick(text)} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}
      aria-label={`Use the example: ${text}`} className={`overflow-hidden ${className ?? ""}`}>
      <span key={text} aria-live="off" className="ticker-in inline-block">{text}</span>
    </button>
  );
}
