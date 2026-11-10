"use client";
import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";

const SPRING = { type: "spring", stiffness: 500, damping: 40 } as const;
const SETTLE_MS = 320;

/** The active item's fill, shared by id so it slides to the next active item; the parent needs `relative isolate` (design/11). */
export function ActiveSlide({ id, color, radius = 999, className }: { id: string; color?: string; radius?: number; className?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  // once the slide lands the item wears the fill itself, so its text is read against it (axe color-contrast, WCAG 1.4.3)
  useEffect(() => {
    const span = ref.current; const host = span?.parentElement;
    if (!span || !host) return;
    const t = setTimeout(() => { host.style.backgroundColor = color ?? getComputedStyle(span).backgroundColor; }, reduce ? 0 : SETTLE_MS);
    return () => { clearTimeout(t); host.style.backgroundColor = ""; };
  }, [color, reduce]);
  return <motion.span ref={ref} aria-hidden layoutId={id} transition={reduce ? { duration: 0 } : SPRING} className={`absolute inset-0 -z-10 ${className ?? ""}`} style={{ background: color, borderRadius: radius }} />;
}
