"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { whenSeen } from "./motion";

/** A figure that counts up from 0 once it is seen (on screen, the split parted: ui/motion), not on mount, when it is often under the split
 *  or below the fold (the owner 2026-12-08: "animate all the charts and graphs properly"); the server and a reduced-motion reader get the
 *  final figure (client call 2026-11-04). */
export function CountUp({ to, ms = 800 }: { to: number; ms?: number }) {
  const [k, setK] = useState(1);
  const ref = useRef<HTMLSpanElement>(null);
  // counts once, on arrival; a later figure shows through the same count, never restarting it
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    // a hidden tab stops animation frames, which would leave the count on its first frame
    const settle = () => { if (document.hidden) { cancelAnimationFrame(raf); setK(1); } };
    const stop = whenSeen(el, () => {
      const t0 = performance.now();
      const tick = (now: number) => { const t = Math.min(1, (now - t0) / ms); setK(1 - (1 - t) ** 3); if (t < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
      settle(); document.addEventListener("visibilitychange", settle);
    }, "0px");
    if (!stop) return;
    setK(0); // the wait frame, set before the browser paints
    return () => { stop(); cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", settle); setK(1); };
  }, [ms]);
  return <span ref={ref}>{k === 1 ? to : Number.isInteger(to) ? Math.round(to * k) : (to * k).toFixed(1)}</span>;
}
