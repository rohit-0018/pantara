"use client";
import { useEffect, useState } from "react";

/** A figure that counts up from 0 on mount; the server and a reduced-motion reader get the final figure (client call 2026-11-04). */
export function CountUp({ to, ms = 800 }: { to: number; ms?: number }) {
  const [k, setK] = useState(1);
  // counts once, on arrival; a later figure shows through the same count, never restarting it
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0; const t0 = performance.now();
    const tick = (now: number) => { const t = Math.min(1, (now - t0) / ms); setK(1 - (1 - t) ** 3); if (t < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); setK(1); };
  }, [ms]);
  return <>{k === 1 ? to : Number.isInteger(to) ? Math.round(to * k) : (to * k).toFixed(1)}</>;
}
