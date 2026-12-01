"use client";
// A band of the work done here (the user, 2026-12-01: "the website needs to be more lively"): two rows of it in type as large as the page's
// headings, solid and outlined in turn with a cell of the mark between, running across the whole window in opposite directions. The page's
// own scroll drives them: faster as it scrolls faster, turning back when it scrolls up. Words a reader has already met, so the band is
// hidden from a screen reader; with reduced motion it stands.
import { useRef } from "react";
import { m, useAnimationFrame, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from "motion/react";

const WORK = ["Websites", "Token audits", "Pitch decks", "Brands", "Contracts", "Research", "Launches", "Terms and policies", "Pictures", "Analytics"];
/** Keeps a row's place in the first of its two copies (-50% to 0), so it runs without a seam. */
const wrap = (v: number) => v - (Math.floor(v / 50) + 1) * 50;

function Row({ words, speed }: { words: string[]; /** % of the row a second, its sign the way it runs */ speed: number }) {
  const still = !!useReducedMotion();
  const x = useMotionValue(-25);
  const { scrollY } = useScroll();
  const pace = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const boost = useTransform(pace, [-1800, 0, 1800], [-6, 0, 6], { clamp: false });
  const way = useRef(1);
  useAnimationFrame((_, delta) => {
    if (still) return;
    const b = boost.get();
    if (b < -0.05) way.current = -1; else if (b > 0.05) way.current = 1;
    x.set(wrap(x.get() + way.current * speed * (1 + Math.abs(b)) * (delta / 1000)));
  });
  const tx = useTransform(x, (n) => `${n}%`);
  return (
    <m.div className="flex w-max" style={{ x: tx }}>
      {[...words, ...words].map((w, i) => (
        <span key={i} className="lp-band-item inline-flex items-center">
          <span className={`lp-display lp-band-word ${i % 2 ? "lp-band-hollow" : ""}`}>{w}</span>
          <span aria-hidden className={`lp-band-cell ${i % 3 === 0 ? "bg-brand" : i % 3 === 1 ? "bg-verified" : "lp-glass"}`} />
        </span>
      ))}
    </m.div>
  );
}

export function Marquee() {
  return (
    <div aria-hidden className="lp-band -mx-[var(--g)] grid gap-[calc(var(--u)*6)] overflow-hidden py-[calc(var(--u)*12)]">
      <Row words={WORK} speed={-2.4} />
      <Row words={[...WORK].reverse()} speed={2.4} />
    </div>
  );
}
