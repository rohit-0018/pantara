"use client";
// More than a market (client 2026-12-01, redrawn the same day after "not clean"): the places beside the market as an index, one row
// each: its number, its name in large type, what it is for. Each row's rule draws in from the left and its name rises out of its mask as it
// comes into view; under the pointer the name slides on, the arrow turns, and a card in the place's colour with its sign follows the
// pointer, leaning the way it moves. On a touch screen there is no card to follow; with reduced motion the rows stand.
import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, m, useMotionValue, useSpring, useTransform, useVelocity, type MotionStyle } from "motion/react";
import { Icon, type IconName } from "@/ui/icons";
import { EASE, Eyebrow, Fill } from "./Bits";

const PLACES: { href: string; name: string; line: string; icon: IconName; hue: string; ink: string }[] = [
  { href: "/societies", name: "Societies", line: "Rooms of companies in one line of work. Jobs posted inside are seen only by its members.", icon: "people", hue: "var(--color-d-rs)", ink: "#ffffff" },
  { href: "/capital", name: "Capital", line: "Raises, posted by checked raisers and read only by checked investors.", icon: "chart", hue: "var(--color-d-cp)", ink: "#1b1420" },
  { href: "/wire", name: "The Wire", line: "What companies say, ship and settle, as it happens.", icon: "wire", hue: "var(--color-d-sc)", ink: "#ffffff" },
  { href: "/inbox", name: "Inbox", line: "People, rooms and requests in one place, with a rule for who may write to you.", icon: "inbox", hue: "var(--color-d-in)", ink: "#ffffff" },
  { href: "/studio/insights", name: "Insights", line: "What your figures say, and how search engines and AI assistants see your site.", icon: "eye", hue: "var(--house-accent)", ink: "#241447" },
];

const ARROW = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[42%]"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const SEEN = { once: true, margin: "-60px" } as const;
// the row watches for itself (its name is hidden in its mask, where the browser would never see it) and tells its parts to come in
const RULE = { hide: { scaleX: 0 }, show: (i: number) => ({ scaleX: 1, transition: { duration: 1.1, ease: EASE, delay: i * 0.08 } }) };
const NAME = { hide: { y: "105%" }, show: (i: number) => ({ y: "0%", transition: { duration: 0.95, ease: EASE, delay: 0.12 + i * 0.08 } }) };
const LINE = { hide: { opacity: 0, y: 14 }, show: (i: number) => ({ opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE, delay: 0.25 + i * 0.08 } }) };

function Row({ p, i, onEnter }: { p: (typeof PLACES)[number]; i: number; onEnter: (e?: React.PointerEvent) => void }) {
  return (
    <m.li className="relative" initial="hide" whileInView="show" viewport={SEEN}>
      <m.span aria-hidden className="lp-row-rule" variants={RULE} custom={i} />
      <Link href={p.href} onPointerEnter={onEnter} onFocus={() => onEnter()}
        className="lp-row grid grid-cols-[calc(var(--u)*64)_minmax(0,1fr)_auto] md:grid-cols-[calc(var(--u)*110)_minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-x-[calc(var(--u)*24)] gap-y-[calc(var(--u)*6)] py-[calc(var(--u)*30)] cursor-pointer">
        <span className="lp-sm font-semibold text-ink-3 tabular-nums">0{i + 1}</span>
        <span className="lp-row-mask block overflow-hidden pb-[0.08em] -mb-[0.08em]">
          <m.span className="block lp-display lp-d3 text-ink" variants={NAME} custom={i}>{p.name}</m.span>
        </span>
        <m.span className="lp-body text-ink-2 max-w-[calc(var(--u)*460)] max-md:col-start-2 max-md:col-span-2 max-md:row-start-2" variants={LINE} custom={i}>{p.line}</m.span>
        <span aria-hidden className="lp-row-go grid place-items-center size-[max(40px,calc(var(--u)*56))] rounded-full max-md:col-start-3 max-md:row-start-1">{ARROW}</span>
      </Link>
    </m.li>
  );
}

export function MoreThan() {
  const list = useRef<HTMLUListElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const mx = useMotionValue(0), my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 260, damping: 28, mass: 0.6 }), y = useSpring(my, { stiffness: 260, damping: 28, mass: 0.6 });
  const lean = useTransform(useVelocity(x), [-2400, 2400], [-16, 16], { clamp: true });
  const move = (e: React.PointerEvent) => {
    const r = list.current?.getBoundingClientRect();
    if (!r) return;
    mx.set(e.clientX - r.left); my.set(e.clientY - r.top);
  };
  // the card comes in where the pointer is, not from where it last left
  const enter = (i: number, e?: React.PointerEvent) => {
    if (e) move(e);
    if (hover === null) { x.jump(mx.get()); y.jump(my.get()); }
    setHover(i);
  };
  const on = hover === null ? null : PLACES[hover]!;
  return (
    <section id="places" aria-labelledby="lp-more-h" className="grid gap-[calc(var(--u)*64)]">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_auto] gap-[calc(var(--u)*28)] items-end">
        <div className="grid gap-[calc(var(--u)*20)] justify-items-start">
          <Eyebrow>More than a market</Eyebrow>
          <Fill kind="mask" id="lp-more-h" lines={["Everything a company", "needs, beside it."]} className="lp-display lp-d2" />
        </div>
        <p className="lp-lead text-ink-2 max-w-[calc(var(--u)*420)]">One account opens all of it. Each place is on the rail once you are in.</p>
      </div>
      <ul ref={list} className="relative" onPointerMove={move} onPointerLeave={() => setHover(null)}>
        {PLACES.map((p, i) => <Row key={p.href} p={p} i={i} onEnter={(e) => enter(i, e)} />)}
        <m.li aria-hidden className="relative h-px" initial="hide" whileInView="show" viewport={SEEN}><m.span className="lp-row-rule" variants={RULE} custom={PLACES.length} /></m.li>
        <AnimatePresence>
          {on && (
            <m.li key="follow" aria-hidden className="lp-follow grid place-items-center" style={{ x, y, rotate: lean, "--c": on.hue, "--k": on.ink } as MotionStyle}
              initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
              <AnimatePresence mode="popLayout" initial={false}>
                <m.span key={on.name} className="grid justify-items-center gap-[calc(var(--u)*14)]" initial={{ y: "40%", opacity: 0 }} animate={{ y: "0%", opacity: 1 }} exit={{ y: "-40%", opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
                  <Icon name={on.icon} size={64} className="size-[calc(var(--u)*96)]" />
                  <span className="lp-d4 font-display font-[800]">{on.name}</span>
                </m.span>
              </AnimatePresence>
            </m.li>
          )}
        </AnimatePresence>
      </ul>
    </section>
  );
}
