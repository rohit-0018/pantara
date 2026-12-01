"use client";
// What Pantara AI makes itself (client 2026-12-01, redrawn the same day after "not clean"): six kinds of work as a deck of cards, stacked
// when the band comes in and fanning out across it in 3D as the page scrolls, like a hand being spread; each card says what it makes with
// a small screen of it as the product would show it; under the pointer a card rises and turns level as its neighbours lean away. On a
// phone the deck is a row that drags with a finger or a mouse and settles on a card. On a phone the deck is a row to swipe; with reduced motion it stands fanned.
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { m, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { Cta, Eyebrow, Fill } from "./Bits";

type Kind = "site" | "code" | "doc" | "deck" | "pic" | "chart";
const CARDS: { title: string; line: string; bg: string; ink: string; draw: Kind }[] = [
  { title: "Websites", line: "Landing pages and sites, drawn, written and put live.", bg: "var(--color-d-fe)", ink: "#ffffff", draw: "site" },
  { title: "Code and contracts", line: "Written with the tests that prove them.", bg: "var(--color-brand-deep)", ink: "#ffffff", draw: "code" },
  { title: "Terms and policies", line: "Terms, privacy and the papers a company needs.", bg: "var(--color-surface)", ink: "var(--color-ink)", draw: "doc" },
  { title: "Pitch decks", line: "The story of a raise, slide by slide.", bg: "var(--color-brand)", ink: "#1b1420", draw: "deck" },
  { title: "Pictures", line: "For a page, a post or a deck.", bg: "var(--color-d-pr)", ink: "#ffffff", draw: "pic" },
  { title: "Analytics, SEO and GEO", line: "How people, search engines and AI assistants find you.", bg: "var(--color-verified)", ink: "#0d2417", draw: "chart" },
];

// The card's picture (the user, 2026-12-01: "use proper images, the images are bad"): a small screen of the thing Pantara AI makes, drawn
// as the product would show it, with real words, and the house's own photographs (public/card-bg, credited there) where it makes pictures.
// Pictures only: hidden from a screen reader, which has the card's title and line.
const PHOTO = (name: string) => `/card-bg/${name}-sm.jpg`;
const t = (n: number) => `calc(var(--u) * ${n})`; // a size in the page's scale, for the few drawn sizes that are not classes

function Photo({ name, className = "" }: { name: string; className?: string }) {
  return <span className={`relative block overflow-hidden ${className}`}><Image src={PHOTO(name)} alt="" fill sizes="(min-width: 768px) 220px, 200px" className="object-cover" /></span>;
}

function Shot({ kind }: { kind: Kind }) {
  if (kind === "site") return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)] bg-surface text-ink">
      <span className="flex items-center gap-[calc(var(--u)*4)] h-[calc(var(--u)*20)] px-[calc(var(--u)*8)] bg-sunk">
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} className="size-[calc(var(--u)*5)] rounded-full" style={{ background: c }} />)}
        <span className="lp-shot-xs ml-[calc(var(--u)*6)] px-[calc(var(--u)*8)] rounded-full bg-surface text-ink-3">halide.studio</span>
      </span>
      <span className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-[calc(var(--u)*8)] p-[calc(var(--u)*10)]">
        <span className="grid content-center gap-[calc(var(--u)*6)]">
          <span className="font-display font-[800] leading-[0.98] tracking-[-0.03em]" style={{ fontSize: t(14) }}>Audits that ship on time.</span>
          <span className="lp-shot-xs text-ink-3">Security reviews for teams that move fast.</span>
          <span className="lp-shot-xs justify-self-start px-[calc(var(--u)*8)] py-[calc(var(--u)*3)] rounded-full bg-brand text-[#1b1420] font-semibold">Book an audit</span>
        </span>
        <Photo name="metropolis" className="rounded-[calc(var(--u)*8)]" />
      </span>
    </span>
  );
  if (kind === "code") {
    const K = "text-[#ff8a70]", F = "text-[#5fe0a1]", S = "text-[#e0b843]";
    const lines: React.ReactNode[] = [
      <><span className={K}>contract</span> <span className={F}>Escrow</span> {"{"}</>,
      <>&nbsp;&nbsp;<span className={K}>function</span> <span className={F}>release</span>() {"{"}</>,
      <>&nbsp;&nbsp;&nbsp;&nbsp;<span className={K}>require</span>(bothTicked, <span className={S}>&quot;not yet&quot;</span>);</>,
      <>&nbsp;&nbsp;&nbsp;&nbsp;maker.<span className={F}>transfer</span>(held);</>,
      <>&nbsp;&nbsp;{"}"}</>,
      <>{"}"}</>,
    ];
    return (
      <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] bg-[#221534] text-[#c6bdd6]">
        <span className="flex items-center h-[calc(var(--u)*20)] px-[calc(var(--u)*10)] border-b border-white/10"><span className="lp-shot-xs text-[#fdfbff]">Escrow.sol</span></span>
        <span className="grid content-center gap-[calc(var(--u)*3)] px-[calc(var(--u)*10)] py-[calc(var(--u)*8)] lp-shot-code min-h-0 overflow-hidden">
          {lines.map((l, k) => <span key={k} className="flex gap-[calc(var(--u)*8)] whitespace-nowrap"><span className="w-[calc(var(--u)*8)] text-right text-[#877b9e]">{k + 1}</span><span>{l}</span></span>)}
        </span>
        <span className="flex items-center gap-[calc(var(--u)*6)] h-[calc(var(--u)*22)] px-[calc(var(--u)*10)] bg-[#12b76a]/15 lp-shot-xs text-[#5fe0a1] font-semibold">
          <span className="size-[calc(var(--u)*7)] rounded-full bg-[#12b76a]" />6 tests passed
        </span>
      </span>
    );
  }
  if (kind === "doc") return (
    <span className="lp-shot relative grid content-start gap-[calc(var(--u)*6)] bg-paper text-ink p-[calc(var(--u)*14)]">
      <span className="font-display font-[800] tracking-[-0.02em]" style={{ fontSize: t(13) }}>Terms of service</span>
      <span className="lp-shot-xs text-ink-3">Halide Audits · updated 1 December 2026</span>
      {[["1. Who we are", [92, 70]], ["2. Paying for work", [88, 80, 46]], ["3. Your data", [84, 60]]].map(([h, ws]) => (
        <span key={h as string} className="grid gap-[calc(var(--u)*3)] mt-[calc(var(--u)*2)]">
          <span className="lp-shot-xs font-semibold">{h as string}</span>
          {(ws as number[]).map((w, k) => <span key={k} className="h-[calc(var(--u)*3)] rounded-full bg-ink/15" style={{ width: `${w}%` }} />)}
        </span>
      ))}
      <span className="absolute right-[calc(var(--u)*12)] bottom-[calc(var(--u)*12)] grid place-items-center size-[calc(var(--u)*34)] rounded-full bg-brand text-[#1b1420] font-display font-[800] rotate-[-12deg]" style={{ fontSize: t(7) }}>SIGNED</span>
    </span>
  );
  if (kind === "deck") return (
    <span className="grid grid-rows-[minmax(0,1fr)_auto] gap-[calc(var(--u)*6)] h-full">
      <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)] gap-[calc(var(--u)*6)] bg-brand-deep text-[#fdfbff] p-[calc(var(--u)*12)]">
        <span className="grid gap-[calc(var(--u)*2)]">
          <span className="lp-shot-xs text-[#c6bdd6]">Seed round · 2027</span>
          <span className="font-display font-[800] tracking-[-0.04em] leading-none" style={{ fontSize: t(22) }}>£400k</span>
        </span>
        <span className="flex items-end gap-[calc(var(--u)*5)] min-h-0">
          {[["Q1", 30], ["Q2", 48], ["Q3", 66], ["Q4", 100]].map(([q, hgt], k) => (
            <span key={q} className="flex-1 flex flex-col justify-end gap-[calc(var(--u)*3)] h-full">
              <span className="rounded-t-[calc(var(--u)*3)]" style={{ height: `${hgt}%`, background: k === 3 ? "var(--color-brand)" : "rgb(253 251 255 / .22)" }} />
              <span className="lp-shot-xs text-center text-[#877b9e]">{q}</span>
            </span>
          ))}
        </span>
      </span>
      <span className="grid grid-cols-3 gap-[calc(var(--u)*5)]">
        {[0, 1, 2].map((k) => <span key={k} className={`h-[calc(var(--u)*26)] rounded-[calc(var(--u)*5)] bg-brand-deep ${k === 1 ? "ring-2 ring-[#fdfbff]" : "opacity-70"}`} />)}
      </span>
    </span>
  );
  if (kind === "pic") return (
    <span className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] grid-rows-2 gap-[calc(var(--u)*6)] h-full">
      <span className="relative row-span-2 grid"><Photo name="coast" className="h-full rounded-[calc(var(--u)*10)]" />
        <span className="lp-shot-xs absolute left-[calc(var(--u)*6)] bottom-[calc(var(--u)*6)] px-[calc(var(--u)*7)] py-[calc(var(--u)*2)] rounded-full bg-surface/90 text-ink font-semibold">4 versions</span></span>
      <Photo name="fjord" className="rounded-[calc(var(--u)*10)]" />
      <Photo name="skyline" className="rounded-[calc(var(--u)*10)]" />
    </span>
  );
  return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] gap-[calc(var(--u)*6)] bg-surface text-ink p-[calc(var(--u)*12)]">
      <span className="flex items-end justify-between">
        <span className="grid"><span className="lp-shot-xs text-ink-3">Visits this month</span><span className="font-display font-[800] tracking-[-0.03em] leading-none" style={{ fontSize: t(18) }}>12,480</span></span>
        <span className="lp-shot-xs px-[calc(var(--u)*6)] py-[calc(var(--u)*2)] rounded-full bg-verified-room text-verified-deep font-semibold">+38%</span>
      </span>
      <svg viewBox="0 0 120 44" preserveAspectRatio="none" className="w-full h-full">
        <path d="M0 40 L14 34 L28 36 L42 26 L56 28 L70 18 L84 20 L98 9 L120 4 L120 44 L0 44 Z" fill="var(--color-verified)" fillOpacity="0.14" />
        <path d="M0 40 L14 34 L28 36 L42 26 L56 28 L70 18 L84 20 L98 9 L120 4" fill="none" stroke="var(--color-verified)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <span className="flex flex-wrap gap-[calc(var(--u)*4)]">
        <span className="lp-shot-xs px-[calc(var(--u)*6)] py-[calc(var(--u)*2)] rounded-full bg-sunk">Cited in 3 AI answers</span>
        <span className="lp-shot-xs px-[calc(var(--u)*6)] py-[calc(var(--u)*2)] rounded-full bg-sunk">1st for token audits</span>
      </span>
    </span>
  );
}

function Face({ c, i }: { c: (typeof CARDS)[number]; i: number }) {
  return (
    <article className="lp-fan-face" style={{ "--c": c.bg, color: c.ink } as React.CSSProperties}>
      <span className="lp-xs font-semibold tabular-nums opacity-70">0{i + 1}</span>
      <span aria-hidden className="grid min-h-0 py-[calc(var(--u)*14)]"><Shot kind={c.draw} /></span>
      <span className="grid gap-[calc(var(--u)*8)]">
        <h3 className="lp-d4 font-display font-[800]">{c.title}</h3>
        <span className="lp-sm opacity-80">{c.line}</span>
      </span>
    </article>
  );
}

const SETTLE = { stiffness: 260, damping: 26, mass: 0.6 };

/** One card of the deck: from the stack (p 0) to its place in the fan (p 1), further out and turned the further it is from the middle.
 *  Under the pointer it rises, turns level and grows a little while the cards either side lean away to give it room; the card's place
 *  in the fan stays where it was, so the pointer never loses it (house rule 2026-10-29). */
function FanCard({ c, i, p, hover, onHover }: { c: (typeof CARDS)[number]; i: number; p: MotionValue<number>; hover: number | null; onHover: (i: number) => void }) {
  const k = i - (CARDS.length - 1) / 2;
  const on = hover === i;
  const push = useSpring(0, SETTLE), lift = useSpring(0, SETTLE), grow = useSpring(1, SETTLE), level = useSpring(0, SETTLE);
  useEffect(() => {
    const away = hover === null || hover === i ? 0 : Math.sign(i - hover) * (14 / Math.sqrt(Math.abs(i - hover)));
    push.set(away); lift.set(on ? -9 : 0); grow.set(on ? 1.05 : hover === null ? 1 : 0.97); level.set(on ? 1 : 0);
  }, [hover, i, on, push, lift, grow, level]);
  const turn = (v: number) => k * (1.6 + 6.4 * v);
  const x = useTransform(() => `${k * (5 + 74 * p.get()) + push.get()}%`);
  const y = useTransform(p, (v) => `${(k * k * 2.4 + Math.abs(k) * 1.2) * v}%`);
  const rotateZ = useTransform(p, turn);
  const rotateY = useTransform(p, (v) => k * -6 * v);
  const rise = useTransform(lift, (v) => `${v}%`);
  const straight = useTransform(() => -turn(p.get()) * level.get());
  return (
    <m.li className="lp-fan-card" data-on={on || undefined} style={{ x, y, rotateZ, rotateY, zIndex: on ? 20 : undefined }} onPointerEnter={() => onHover(i)}>
      <m.div className="h-full" style={{ y: rise, rotate: straight, scale: grow }}><Face c={c} i={i} /></m.div>
    </m.li>
  );
}

const SWIPE_STEP = 280 + 12; // a phone's card and the gap after it: a drag settles on a card

export function AiWork() {
  const ref = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const still = !!useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const spread = useSpring(scrollYProgress, { stiffness: 70, damping: 20, mass: 0.6 });
  const open = useMotionValue(1);
  const [hover, setHover] = useState<number | null>(null);
  return (
    <section id="ai" aria-labelledby="lp-ai-h" className="grid gap-[calc(var(--u)*64)]">
      <div className="grid gap-[calc(var(--u)*24)] justify-items-center text-center">
        <Eyebrow>Pantara AI</Eyebrow>
        <Fill kind="blur" id="lp-ai-h" lines={["It does part of", "the work itself."]} className="lp-display lp-d2" />
        <p className="lp-lead text-ink-2 max-w-[calc(var(--u)*600)]">These it makes without a person. Whatever needs one goes to the market, priced and held.</p>
      </div>
      <div ref={ref} className="lp-fan max-md:hidden">
        <ul aria-label="What Pantara AI makes" onPointerLeave={() => setHover(null)}>{CARDS.map((c, i) => <FanCard key={c.title} c={c} i={i} p={still ? open : spread} hover={hover} onHover={setHover} />)}</ul>
      </div>
      {/* a phone: the deck as a row to swipe */}
      <div ref={rail} className="md:hidden -mx-[var(--g)] overflow-hidden">
        <m.ul aria-label="What Pantara AI makes" className="lp-swipe flex gap-3 w-max px-[var(--g)] pb-4 cursor-grab active:cursor-grabbing" drag="x" dragConstraints={rail} dragElastic={0.12}
          dragTransition={{ power: 0.3, timeConstant: 220, modifyTarget: (to) => Math.round(to / SWIPE_STEP) * SWIPE_STEP }}>
          {CARDS.map((c, i) => <li key={c.title} className="shrink-0 select-none"><Face c={c} i={i} /></li>)}
        </m.ul>
      </div>
      <div className="justify-self-center"><Cta href="/market" tone="ink">See what is open</Cta></div>
    </section>
  );
}
