"use client";
// The Plans page's motion (user 2026-11-27: "this entire page should be very animated", in the manner of motion.dev): a figure that counts
// up from nothing the first time it comes into view, and a block that rises into place as it scrolls in. Both travel and never hide: the
// figure is written in full on the server and the block is only moved, so nothing waits on the script; both stand still for reduced motion.
import { useEffect, useRef } from "react";
import { LazyMotion, animate, domAnimation, m, useInView, useReducedMotion } from "motion/react";

const EASE = [0.16, 1, 0.3, 1] as const;

/** A whole number that counts up to itself once it is in view. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, margin: "-40px" });
  const still = useReducedMotion();
  useEffect(() => {
    if (!seen || still || !ref.current || value <= 0) return;
    const out = ref.current;
    const run = animate(0, value, { duration: 1.2, ease: EASE, onUpdate: (v) => { out.textContent = Math.round(v).toLocaleString("en-GB"); } });
    return () => run.stop();
  }, [seen, still, value]);
  return <span ref={ref} className={className}>{value.toLocaleString("en-GB")}</span>;
}

/** A block that rises into place, tipped back and settling flat, as it scrolls into view; `at` staggers blocks side by side. */
export function Rise({ children, className, at = 0 }: { children: React.ReactNode; className?: string; at?: number }) {
  const still = useReducedMotion();
  return (
    <LazyMotion features={domAnimation}>
      <m.div className={className} style={{ transformPerspective: 1200 }} initial={still ? false : { y: 48, rotateX: 8 }} whileInView={{ y: 0, rotateX: 0 }}
        viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.9, ease: EASE, delay: at * 0.12 }}>
        {children}
      </m.div>
    </LazyMotion>
  );
}
