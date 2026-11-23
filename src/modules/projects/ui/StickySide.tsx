"use client";
// A side column that sticks beside the map without trapping its own content: a short one sticks by its top, a tall one by its bottom
// once it has been scrolled to the end (the top is set from its height, never a scroll inside the column).
import { useEffect, useRef } from "react";

export function StickySide({ label, className, children }: { /** names it as a side column; without one it is a plain block (the map's) */ label?: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const place = () => { el.style.top = `${Math.min(16, window.innerHeight - el.offsetHeight - 16)}px`; };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    window.addEventListener("resize", place);
    return () => { ro.disconnect(); window.removeEventListener("resize", place); };
  }, []);
  return label ? <aside ref={ref} aria-label={label} className={className} style={{ top: 16 }}>{children}</aside> : <div ref={ref} className={className} style={{ top: 16 }}>{children}</div>;
}
