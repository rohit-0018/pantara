"use client";
// More than a market (client 2026-12-01, redrawn the same day after "not clean"; the user, 2026-12-03: "Capital markets, not Capital, show
// everything else"): every place beside the market as an index, one row each: its number, its name, what it is for. Each row's rule draws
// in from the left and its name rises out of its mask as it comes into view; under the pointer the name slides on, the arrow turns, and a
// card in the place's colour with its sign follows the pointer, leaning the way it moves. Two columns on a wide window so the longer list
// stays one screen's read; what is coming (Pantara Life, Network, The Race, Workroom, more analytics) is there too, said as coming
// soon, with no way in yet. On a touch screen there is no card to follow;
// with reduced motion the rows stand.
import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, m, useMotionValue, useSpring, useTransform, useVelocity, type MotionStyle } from "motion/react";
import { Icon, type IconName } from "@/ui/icons";
import { EASE, Eyebrow, Fill } from "./Bits";
import "./landing-d.css";

type Place = { href: string | null; name: string; line: string; icon: IconName; hue: string; ink: string };
const PLACES: Place[] = [
  { href: "/societies", name: "Societies", line: "Rooms of companies in one line of work. Jobs posted inside are seen only by its members.", icon: "people", hue: "var(--color-d-rs)", ink: "#ffffff" },
  { href: "/capital", name: "Capital markets", line: "Raises posted by checked raisers, read only by checked investors.", icon: "chart", hue: "var(--color-d-cp)", ink: "#1b1420" },
  { href: "/wire", name: "The Wire", line: "What companies say, ship and settle, as it happens.", icon: "wire", hue: "var(--color-d-sc)", ink: "#ffffff" },
  { href: "/inbox", name: "Inbox", line: "Private messages and requests, with a rule for who may write to you.", icon: "inbox", hue: "var(--color-d-in)", ink: "#ffffff" },
  { href: "/work", name: "My Work", line: "Every job you posted or took, by where it stands.", icon: "work", hue: "var(--color-d-pr)", ink: "#ffffff" },
  { href: "/money", name: "Money", line: "What is held, what is coming to you and when it lands.", icon: "money", hue: "var(--color-verified)", ink: "#0d2417" },
  { href: "/studio", name: "The Studio", line: "Say what you need. Pantara AI plans it and makes part of it.", icon: "bolt", hue: "var(--color-brand)", ink: "#1b1420" },
  { href: "/projects", name: "Projects", line: "A goal's jobs together, from the first to the last.", icon: "folder", hue: "var(--color-d-le)", ink: "#ffffff" },
  { href: "/studio/insights", name: "Business analytics", line: "Your figures, and how search engines and AI assistants see your site.", icon: "eye", hue: "var(--house-accent)", ink: "#241447" },
  { href: "/record", name: "Record and profiles", line: "Your company's record, and a card for each person on it.", icon: "doc", hue: "var(--color-d-tk)", ink: "#1b1420" },
  { href: "/premium", name: "Plans", line: "More at once, and more Pantara AI, when you need it.", icon: "crown", hue: "var(--color-d-fe)", ink: "#ffffff" },
  { href: "/market", name: "Market", line: "Every open job, priced up front, by field and by budget.", icon: "market", hue: "var(--color-d-ds)", ink: "#1b1420" },
  { href: "/directory", name: "Companies", line: "Who does what, from the work they finished here. Shortlist the ones you like.", icon: "building", hue: "var(--color-d-gr)", ink: "#0d2417" },
  // coming soon, said as coming (the client, 2026-12-03: "even if pantara life is not out on beta, it's still pantara, so mention all of it")
  { href: null, name: "Pantara Life", line: "The person behind the work: interests, causes and goals, and the people worth meeting through them.", icon: "sprout", hue: "var(--color-ink)", ink: "#ffffff" },
  { href: null, name: "Network", line: "Who you know, who they know, and the shortest way to the right person.", icon: "people", hue: "var(--color-d-in)", ink: "#ffffff" },
  { href: null, name: "The Race", line: "A place on the boards, earned by the work you finish.", icon: "flame", hue: "var(--color-brand)", ink: "#1b1420" },
  { href: null, name: "Workroom", line: "Calls, notes and files, kept with the job they are about.", icon: "mic", hue: "var(--color-d-le)", ink: "#ffffff" },
  { href: null, name: "Supply chain and competitors", line: "Business analytics reads who you buy from and who you sell against.", icon: "sliders", hue: "var(--house-accent)", ink: "#241447" },
  { href: null, name: "Verticals", line: "How work like yours moves across your sector, market by market.", icon: "chart", hue: "var(--color-d-cp)", ink: "#1b1420" },
];

const ARROW = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[42%]"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const SEEN = { once: true, margin: "-60px" } as const;
// the row watches for itself (its name is hidden in its mask, where the browser would never see it) and tells its parts to come in
const RULE = { hide: { scaleX: 0 }, show: (i: number) => ({ scaleX: 1, transition: { duration: 1.1, ease: EASE, delay: (i % 6) * 0.08 } }) };
const NAME = { hide: { y: "105%" }, show: (i: number) => ({ y: "0%", transition: { duration: 0.95, ease: EASE, delay: 0.12 + (i % 6) * 0.08 } }) };
const LINE = { hide: { opacity: 0, y: 14 }, show: (i: number) => ({ opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE, delay: 0.25 + (i % 6) * 0.08 } }) };

function Row({ p, i, onEnter }: { p: Place; i: number; onEnter: (e?: React.PointerEvent) => void }) {
  const inner = (
    <>
      <span className="lp-sm font-semibold text-ink-3 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
      <span className="grid gap-[calc(var(--u)*6)] min-w-0">
        <span className="lp-row-mask block overflow-hidden pb-[0.08em] -mb-[0.08em]">
          <m.span className="block ld-place-name font-display font-[800] text-ink" variants={NAME} custom={i}>{p.name}</m.span>
        </span>
        <m.span className="lp-sm text-ink-2 max-w-[calc(var(--u)*440)]" variants={LINE} custom={i}>{p.line}</m.span>
      </span>
      {p.href
        ? <span aria-hidden className="lp-row-go grid place-items-center size-[max(36px,calc(var(--u)*48))] rounded-full">{ARROW}</span>
        : <span className="lp-xs inline-flex items-center h-[max(28px,calc(var(--u)*32))] px-[calc(var(--u)*12)] rounded-full font-bold whitespace-nowrap" style={{ background: "var(--house-room)", color: "var(--house-ink)" }}>Coming soon</span>}
    </>
  );
  const cls = "lp-row grid grid-cols-[calc(var(--u)*44)_minmax(0,1fr)_auto] items-center gap-x-[calc(var(--u)*18)] py-[calc(var(--u)*24)]";
  return (
    <m.li className="relative" initial="hide" whileInView="show" viewport={SEEN}>
      <m.span aria-hidden className="lp-row-rule" variants={RULE} custom={i} />
      {p.href
        ? <Link href={p.href} onPointerEnter={onEnter} onFocus={() => onEnter()} className={`${cls} cursor-pointer`}>{inner}</Link>
        : <div onPointerEnter={onEnter} className={cls}>{inner}</div>}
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
      </div>
      <ul ref={list} className="ld-places relative grid md:grid-cols-2 md:gap-x-[calc(var(--u)*56)]" onPointerMove={move} onPointerLeave={() => setHover(null)}>
        {PLACES.map((p, i) => <Row key={p.name} p={p} i={i} onEnter={(e) => enter(i, e)} />)}
        <AnimatePresence>
          {on && (
            <m.li key="follow" aria-hidden className="lp-follow grid place-items-center" style={{ x, y, rotate: lean, "--c": on.hue, "--k": on.ink } as MotionStyle}
              initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
              <AnimatePresence mode="popLayout" initial={false}>
                <m.span key={on.name} className="grid justify-items-center gap-[calc(var(--u)*14)] text-center px-[calc(var(--u)*16)]" initial={{ y: "40%", opacity: 0 }} animate={{ y: "0%", opacity: 1 }} exit={{ y: "-40%", opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
                  <Icon name={on.icon} size={64} className="size-[calc(var(--u)*96)]" />
                  <span className="lp-d4 font-display font-[800]">{on.name}</span>
                  {!on.href && <span className="lp-xs font-bold">Coming soon</span>}
                </m.span>
              </AnimatePresence>
            </m.li>
          )}
        </AnimatePresence>
      </ul>
    </section>
  );
}
