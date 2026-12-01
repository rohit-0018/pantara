"use client";
// The two sides of every job (client 2026-12-01, redrawn the same day after "not clean"): the promise's two halves as one line each, in
// type as wide as the window, sliding across it in opposite directions as the page scrolls, a block of the mark turning beside each (the
// persimmon of asking, the green of done). Under each line, what that side gets and its way in. With reduced motion the lines stand.
import { useRef } from "react";
import { useReducedMotion, useScroll, useTransform } from "motion/react";
import { Block3, Cta, Eyebrow, Fill } from "./Bits";

type Side = { big: string; head: string; line: string; cta: string; href: string; tone: string; dir: 1 | -1 };

function Row({ s, still }: { s: Side; still: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], s.dir > 0 ? ["20%", "-10%"] : ["-20%", "10%"]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [-35, 145 * s.dir]);
  const rotateY = useTransform(scrollYProgress, [0, 1], [30, 300 * s.dir]);
  const end = s.dir < 0;
  return (
    <div ref={ref} className={`grid gap-[calc(var(--u)*40)] ${end ? "md:justify-items-end md:text-right" : ""}`}>
      <Fill as="h3" lines={[s.big]} className="lp-display lp-d0 whitespace-nowrap" style={still ? undefined : { x }} />
      <div className={`flex max-md:flex-col max-md:items-start items-center gap-[calc(var(--u)*36)] ${end ? "md:flex-row-reverse" : ""}`}>
        <span className="lp-block-stage"><Block3 tone={s.tone} size={92} style={still ? { rotateX: -24, rotateY: 36 } : { rotateX, rotateY }} /></span>
        <div className={`grid gap-[calc(var(--u)*18)] max-w-[calc(var(--u)*580)] justify-items-start ${end ? "md:justify-items-end" : ""}`}>
          <p className="lp-d4 font-display font-[800] text-ink">{s.head}</p>
          <p className="lp-lead text-ink-2">{s.line}</p>
          <Cta href={s.href} tone={end ? "ghost" : "ink"}>{s.cta}</Cta>
        </div>
      </div>
    </div>
  );
}

export function TwoSides() {
  const still = !!useReducedMotion();
  const sides: Side[] = [
    { big: "Ask anyone.", head: "Need something done?", line: "Say it in one sentence. Pantara AI prices it from work that settled here and makes what it can itself; the rest goes to people, your money held until you both tick it done.", cta: "Post what you need", href: "/join", tone: "var(--color-brand)", dir: 1 },
    { big: "Do anything.", head: "Good at something?", line: "Take priced work in fourteen fields. The money is held before you start, and every job you finish goes on your record, confirmed by the other side.", cta: "Find work", href: "/market", tone: "var(--color-verified)", dir: -1 },
  ];
  return (
    <section id="sides" aria-labelledby="lp-sides-h" className="grid gap-[calc(var(--u)*110)]">
      <div className="grid gap-[calc(var(--u)*20)] justify-items-center text-center">
        <Eyebrow>Two sides, one market</Eyebrow>
        <Fill kind="rise" id="lp-sides-h" lines={["One market,", "two ways in."]} className="lp-display lp-d2" />
      </div>
      {sides.map((s) => <Row key={s.big} s={s} still={still} />)}
    </section>
  );
}
