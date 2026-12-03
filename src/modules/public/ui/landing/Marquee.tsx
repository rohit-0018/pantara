"use client";
// A band of the work done here (the user, 2026-12-01: "the website needs to be more lively"): two rows of it in type as large as the page's
// headings, solid and outlined in turn with a cell of the mark between, running across the whole window in opposite directions. The page's
// own scroll drives them: faster as it scrolls faster, turning back when it scrolls up. Words a reader has already met, so the band is
// hidden from a screen reader; with reduced motion it stands. 2026-12-03 (the user: "show more of what sells"): the first row carries every
// kind of work done here, what Pantara AI makes and the market's fields; the second the models the Studio runs on (./offer).
import { useRef } from "react";
import { m, useAnimationFrame, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from "motion/react";
import { AI_MAKES, MARKET_FIELDS, MODELS } from "./offer";

const WORK = [...AI_MAKES, ...MARKET_FIELDS].map((w) => w.title);
const MODEL_NAMES = MODELS.map((x) => x.name);
/** Keeps a row's place in the first of its two copies (-50% to 0), so it runs without a seam. */
const wrap = (v: number) => v - (Math.floor(v / 50) + 1) * 50;

function Row({ words, speed }: { words: string[]; /** % of the row a second, its sign the way it runs */ speed: number }) {
  const still = !!useReducedMotion();
  const x = useMotionValue(-25);
  const { scrollY } = useScroll();
  const pace = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const boost = useTransform(pace, [-1800, 0, 1800], [-2.5, 0, 2.5]); // scrolling speeds it up a little, never more than 3.5 times (the user, 2026-12-03: "reduce speed")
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
      <Row words={WORK} speed={-0.9} />
      <Row words={MODEL_NAMES} speed={0.9} />
    </div>
  );
}
