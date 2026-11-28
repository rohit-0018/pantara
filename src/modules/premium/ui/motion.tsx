"use client";
// The Plans page's motion (user 2026-11-27: "this entire page should be very animated", in the manner of motion.dev): a figure that counts
// up from nothing the first time it comes into view, and a price whose digits roll. They travel and never hide: the figure is written in
// full on the server, so nothing waits on the script; both stand still for reduced motion. The blocks no longer rise in as they scroll
// (2026-11-28): the redrawn page spends its motion on the stage's deal and on what answers the member.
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

/** A figure whose digits roll to their new value, each in its own column, as an odometer turns (a price turned over by the term switch,
 *  user 2026-11-28). Columns are counted from the right, so the units keep their place when the figure grows a digit; the server writes
 *  the figure where it stands, and reduced motion swaps it without the roll. */
export function Roll({ text, className }: { text: string; className?: string }) {
  const still = !!useReducedMotion();
  const chars = [...text];
  return (
    <LazyMotion features={domAnimation}>
      <span className={`inline-flex ${className ?? ""}`}>
        <span className="sr-only">{text}</span>
        <span aria-hidden className="inline-flex">
          {chars.map((c, i) => {
            const at = chars.length - i;
            return /\d/.test(c) ? <Digit key={`d${at}`} d={Number(c)} still={still} at={at} /> : <span key={`c${at}${c}`}>{c}</span>;
          })}
        </span>
      </span>
    </LazyMotion>
  );
}

function Digit({ d, still, at }: { d: number; still: boolean; at: number }) {
  return (
    <span className="relative inline-block overflow-hidden h-[1em] leading-none">
      <span className="invisible">0</span>
      <m.span className="absolute inset-x-0 top-0 flex flex-col" initial={false} animate={{ y: `${-d}em` }}
        transition={still ? { duration: 0 } : { type: "spring", stiffness: 140, damping: 20, delay: at * 0.04 }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <span key={n} className="block h-[1em] leading-none text-center">{n}</span>)}
      </m.span>
    </span>
  );
}
