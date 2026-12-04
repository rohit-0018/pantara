"use client";
// The close (client 2026-12-01, redrawn the same day after "not clean"): the ink room again, the one the opening zoomed into. It comes in
// as a card inside the page's margins and opens out to the whole window as it reaches the top; in it the call to start, and the four
// blocks of the mark floating round it in 3D, each at its own depth, so each drifts at its own speed as the page scrolls, turning as it
// goes and bobbing on its own. The foot of the page sits in the same room. With reduced motion the room stands open and the blocks still.
// 2026-12-03 (the user): the opening's own promise in place of "Say what you want", its two "anything"s orange and green as in the opening;
// the plans have their own band before it (./Plans).
import { useRef } from "react";
import { m, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { Block3, Cta, Eyebrow, Fill } from "./Bits";

const FLOAT = [
  { tone: "var(--color-brand)", at: "left-[7%] top-[16%]", size: 128, depth: 0.55, spin: 1, bob: "7s" },
  { tone: "#4e465b", at: "right-[9%] top-[12%]", size: 86, depth: 0.25, spin: -1, bob: "8.5s" },
  { tone: "#4e465b", at: "left-[15%] bottom-[14%]", size: 70, depth: 0.35, spin: -1, bob: "6.2s" },
  { tone: "var(--color-verified)", at: "right-[4%] bottom-[5%]", size: 140, depth: 0.7, spin: 1, bob: "9s" },
];

function Floater({ f, p, still }: { f: (typeof FLOAT)[number]; p: MotionValue<number>; still: boolean }) {
  const y = useTransform(p, [0, 1], [`${f.depth * 240}%`, `${f.depth * -240}%`]);
  const rotateX = useTransform(p, [0, 1], [-30, 160 * f.spin]);
  const rotateY = useTransform(p, [0, 1], [40, 260 * f.spin]);
  return (
    <span aria-hidden className={`absolute ${f.at} max-md:scale-[0.6]`}>
      <span className="lp-bob block" style={{ "--d": f.bob } as React.CSSProperties}>
        <Block3 tone={f.tone} size={f.size} style={still ? { rotateX: -24, rotateY: 36 } : { y, rotateX, rotateY }} />
      </span>
    </span>
  );
}

export function Finale({ children }: { children?: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const still = !!useReducedMotion();
  const { scrollYProgress: opening } = useScroll({ target: ref, offset: ["start end", "start start"] });
  const clip = useTransform(opening, (v) => {
    const k = (1 - v).toFixed(4), r = ((1 - v) * 64).toFixed(2);
    return `inset(0px calc(var(--g) * ${k}) 0px round calc(var(--u) * ${r}) calc(var(--u) * ${r}) 0px 0px)`;
  });
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end start"] });
  return (
    <m.section ref={ref} data-nav-dark aria-labelledby="lp-end-h" className="lp-finale" style={still ? undefined : { clipPath: clip }}>
      <div className="relative min-h-[100svh] grid place-items-center px-[var(--g)] py-[calc(var(--u)*160)] [perspective:calc(var(--u)*1200)]">
        {FLOAT.map((f, i) => <Floater key={i} f={f} p={p} still={still} />)}
        <div className="relative grid justify-items-center text-center gap-[calc(var(--u)*34)]">
          <Eyebrow tone="oink">Start here</Eyebrow>
          <Fill kind="brighten" id="lp-end-h" lines={["Ask anyone for anything.", "Do anything for anyone."]} marks={{ word: "anything", cls: ["lp-mark-a", "lp-mark-b"] }} className="lp-display lp-d1 lp-fill-oink text-oink" />
          <p className="lp-lead text-oink-2 max-w-[calc(var(--u)*560)]">From the first idea to the exit, it all happens here. Free to join.</p>
          <div className="flex flex-wrap justify-center gap-[calc(var(--u)*12)]">
            <Cta href="/join" tone="brand">Get started</Cta>
            <Cta href="/market" tone="glass">See what is open</Cta>
          </div>
        </div>
      </div>
      {children}
    </m.section>
  );
}
