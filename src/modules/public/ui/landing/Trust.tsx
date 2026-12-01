"use client";
// Trust, built in (client 2026-12-01): four promises as cards that stack as the page scrolls. Each pins under the one before it, and as
// the next slides over it the one beneath shrinks back and tips away, so the stack has depth. Each card draws its promise: a score dial
// that fills as its confirmations tick in, money dropping into a lock that snaps shut on it, settled prices rising to their middle and the
// typical price sliding onto it, a dispute told as its thread, frozen until a person decides; each plays again whenever its card comes up. Every
// promise is one this build enforces. Every size is in the page's scale (the user, 2026-12-01). With reduced motion the cards stand in a
// column and the drawings stand still.
import { useEffect, useRef, useSyncExternalStore } from "react";
import { animate, m, useInView, useMotionValue, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { EASE, Eyebrow, Fill } from "./Bits";

const TICK = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="size-[55%]"><path d="M5 12.5l4.5 4.5L19 7" /></svg>;
const LOCK = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-[55%]"><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
// Each drawing plays when its card is up (half of it on screen) and plays again the next time it comes up (the user, 2026-12-01:
// "animations on each of the 4 cards").
const UP = { amount: 0.5 } as const;
const IN = { hide: { opacity: 0, y: 14 }, show: (d: number) => ({ opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE, delay: d } }) };
const POP = { hide: { opacity: 0, scale: 0.4 }, show: (d: number) => ({ opacity: 1, scale: 1, transition: { type: "spring" as const, stiffness: 320, damping: 15, delay: d } }) };

/** A figure that counts up from nothing while `on`, and back to nothing when it is not, so it counts again the next time. */
function useCount(on: boolean, to: number, delay = 0, duration = 1.5) {
  const v = useMotionValue(0);
  useEffect(() => {
    if (!on) { v.set(0); return; }
    const run = animate(v, to, { duration, delay, ease: EASE });
    return () => run.stop();
  }, [on, to, delay, duration, v]);
  return v;
}
const money = (n: number) => `£${Math.round(n).toLocaleString("en-GB")}`;

/** The record: the score fills as the confirmations arrive, each one ticking in and adding to it. */
function Dial() {
  const ref = useRef<HTMLSpanElement>(null);
  const on = useInView(ref, UP);
  const r = 52, L = 2 * Math.PI * r;
  const score = useCount(on, 82, 0.3, 2.1);
  const shown = useTransform(score, (n) => String(Math.round(n)));
  const dash = useTransform(score, (n) => L * (1 - n / 100));
  const rows = ["Confirmed by Northwind Labs", "Confirmed by Tessellate Design", "Confirmed by Dev Co"];
  return (
    <m.span ref={ref} className="grid gap-[calc(var(--u)*20)] justify-items-center" initial="hide" animate={on ? "show" : "hide"}>
      <span className="relative grid place-items-center size-[calc(var(--u)*150)] md:size-[calc(var(--u)*180)]">
        <svg viewBox="0 0 150 150" className="size-full -rotate-90" aria-hidden>
          <circle cx="75" cy="75" r={r} fill="none" stroke="var(--color-sunk)" strokeWidth="14" />
          <m.circle cx="75" cy="75" r={r} fill="none" stroke="var(--color-verified)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${L} ${L}`} style={{ strokeDashoffset: dash }} />
        </svg>
        <span className="absolute grid justify-items-center">
          <m.b className="font-display font-[800] text-[calc(var(--u)*50)] leading-none tracking-[-0.04em] text-ink tabular-nums">{shown}</m.b>
          <span className="lp-xs font-semibold text-ink-3">Trust Score</span>
        </span>
      </span>
      <span className="grid gap-[calc(var(--u)*8)] w-full max-w-[calc(var(--u)*360)]">
        {rows.map((w, i) => (
          <m.span key={w} variants={IN} custom={0.5 + i * 0.5} className="lp-sm flex items-center gap-[calc(var(--u)*10)] h-[calc(var(--u)*46)] px-[calc(var(--u)*14)] rounded-[calc(var(--u)*14)] bg-sunk font-semibold text-ink">
            <m.span variants={POP} custom={0.65 + i * 0.5} className="grid place-items-center size-[calc(var(--u)*24)] rounded-full bg-verified text-white">{TICK}</m.span>{w}
            <m.span variants={POP} custom={0.8 + i * 0.5} className="ml-auto shrink-0 whitespace-nowrap lp-xs font-semibold text-verified-deep">+1 line</m.span>
          </m.span>
        ))}
      </span>
    </m.span>
  );
}

/** Held money: a flat lock (the one How it works draws), on a loop while its card is up: a coin drops through the open shackle into it,
 *  the shackle snaps shut and the lock settles, then it opens for the next; the sum held counts up beside it. */
const LOOP = { duration: 2.8, repeat: Infinity, ease: "easeInOut" as const };
function Vault() {
  const ref = useRef<HTMLSpanElement>(null);
  const on = useInView(ref, UP);
  const held = useTransform(useCount(on, 6500, 0.4, 1.8), money);
  return (
    <span ref={ref} className="grid gap-[calc(var(--u)*30)] justify-items-center">
      <span aria-hidden className="relative block w-[calc(var(--u)*170)] h-[calc(var(--u)*200)]">
        <m.span className="lp-vault-shackle" initial={false} animate={on ? { y: ["-26%", "-26%", "0%", "0%", "-26%"] } : { y: "-26%" }} transition={on ? { ...LOOP, times: [0, 0.44, 0.52, 0.86, 1] } : { duration: 0.3 }} />
        <m.span className="lp-vault-coin" initial={false} animate={on ? { y: ["0%", "0%", "330%", "330%", "0%"], opacity: [0, 1, 1, 0, 0] } : { opacity: 0 }} transition={on ? { ...LOOP, ease: "easeIn", times: [0, 0.1, 0.4, 0.42, 1] } : { duration: 0.2 }}>£</m.span>
        <m.span className="lp-vault-body" initial={false} animate={on ? { scale: [1, 1, 1.06, 1, 1] } : { scale: 1 }} transition={on ? { ...LOOP, times: [0, 0.52, 0.58, 0.66, 1] } : { duration: 0.2 }}><span className="lp-vault-hole" /></m.span>
      </span>
      <span className="lp-body inline-flex items-center gap-[calc(var(--u)*8)] h-[calc(var(--u)*48)] px-[calc(var(--u)*20)] rounded-full bg-sunk font-semibold text-ink"><m.b className="font-display font-[800] tabular-nums">{held}</m.b> held until you both tick</span>
    </span>
  );
}

/** Fair prices: each settled job stands as a bar with its own dot, then the middle line draws and its price slides onto it. */
function Prices() {
  const ref = useRef<HTMLSpanElement>(null);
  const on = useInView(ref, UP);
  const typical = useTransform(useCount(on, 2400, 1.1, 1.2), money);
  const bars = [38, 52, 61, 66, 70, 74, 82, 95];
  return (
    <m.span ref={ref} className="grid gap-[calc(var(--u)*18)] w-full max-w-[calc(var(--u)*400)]" initial="hide" animate={on ? "show" : "hide"}>
      <span className="relative flex items-end gap-[calc(var(--u)*10)] h-[calc(var(--u)*190)] border-b border-line">
        {bars.map((h, i) => (
          <m.span key={i} className="relative flex-1 rounded-t-[calc(var(--u)*7)] origin-bottom" style={{ height: `${h}%`, background: i === 4 ? "var(--color-brand)" : "var(--color-sunk)" }}
            variants={{ hide: { scaleY: 0 }, show: { scaleY: 1, transition: { duration: 0.8, ease: EASE, delay: 0.1 + i * 0.07 } } }}>
            <m.span aria-hidden className="absolute left-1/2 -translate-x-1/2 -top-[calc(var(--u)*12)] size-[calc(var(--u)*8)] rounded-full" style={{ background: i === 4 ? "var(--color-brand)" : "var(--color-ink-3)" }} variants={POP} custom={0.5 + i * 0.07} />
          </m.span>
        ))}
        <m.span aria-hidden className="absolute left-0 right-0 border-t-2 border-dashed border-ink origin-left" style={{ bottom: "70%" }} variants={{ hide: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.9, ease: EASE, delay: 0.9 } } }} />
        <m.span className="absolute right-0 lp-sm inline-flex items-center gap-[calc(var(--u)*6)] -translate-y-1/2 h-[calc(var(--u)*34)] px-[calc(var(--u)*12)] rounded-full bg-ink text-paper font-semibold" style={{ bottom: "70%" }}
          variants={{ hide: { opacity: 0, x: -60 }, show: { opacity: 1, x: 0, transition: { duration: 0.7, ease: EASE, delay: 1.1 } } }}>Typical <m.b className="font-display font-[800] tabular-nums">{typical}</m.b></m.span>
      </span>
      <m.span className="lp-sm flex items-baseline justify-between text-ink-2" variants={IN} custom={1.4}><span>Front End, from 38 settled jobs</span><span className="lp-xs text-ink-3">No guess under 5</span></m.span>
    </m.span>
  );
}

const TYPE = { hide: { opacity: 0 }, show: (d: number) => ({ opacity: [0, 1, 1, 0], transition: { duration: 0.95, times: [0, 0.15, 0.8, 1], delay: d } }) };
/** Someone typing: three dots, there a moment before their message takes the same place. */
function Typing({ d, end = false }: { d: number; end?: boolean }) {
  return <m.span aria-hidden variants={TYPE} custom={d} className={`lp-typing [grid-area:1/1] ${end ? "justify-self-end bg-ink" : "justify-self-start bg-sunk"}`}><i /><i /><i /></m.span>;
}

/** A disagreement as the thread it is: each side typing and saying its piece, then the money frozen and a person coming in to decide. */
function Dispute() {
  const ref = useRef<HTMLSpanElement>(null);
  const on = useInView(ref, UP);
  return (
    <m.span ref={ref} className="lp-thread grid w-full max-w-[calc(var(--u)*440)]" initial="hide" animate={on ? "show" : "hide"}>
      <span className="flex items-center justify-between gap-[calc(var(--u)*10)] px-[calc(var(--u)*16)] h-[calc(var(--u)*52)] border-b border-line">
        <span className="grid"><span className="lp-sm font-semibold text-ink">Audit the token contract</span><span className="lp-xs text-ink-3">Dev Co and Halide Audits</span></span>
        <m.span variants={POP} custom={2.6} className="lp-xs inline-flex items-center h-[calc(var(--u)*24)] px-[calc(var(--u)*10)] rounded-full bg-disputed-room text-disputed-deep font-semibold">In dispute</m.span>
      </span>
      <span className="grid gap-[calc(var(--u)*12)] p-[calc(var(--u)*16)]">
        <span className="grid">
          <Typing d={0.2} />
          <m.span variants={IN} custom={1.05} className="[grid-area:1/1] grid gap-[calc(var(--u)*4)] justify-items-start">
            <span className="lp-xs flex items-center gap-[calc(var(--u)*6)] text-ink-3"><span className="grid place-items-center size-[calc(var(--u)*20)] rounded-full bg-d-pr text-white font-semibold">D</span>Dev Co · 10:42</span>
            <span className="lp-bubble-in lp-sm">The checks were not all met.</span>
          </m.span>
        </span>
        <span className="grid">
          <Typing d={1.45} end />
          <m.span variants={IN} custom={2.3} className="[grid-area:1/1] grid gap-[calc(var(--u)*4)] justify-items-end">
            <span className="lp-xs flex items-center gap-[calc(var(--u)*6)] text-ink-3">Halide Audits · 10:44<span className="grid place-items-center size-[calc(var(--u)*20)] rounded-full bg-d-sc text-white font-semibold">H</span></span>
            <span className="lp-bubble-out lp-sm grid gap-[calc(var(--u)*6)]">They were. Here is the report.
              <span className="lp-xs inline-flex items-center gap-[calc(var(--u)*6)] justify-self-start h-[calc(var(--u)*24)] px-[calc(var(--u)*8)] rounded-[calc(var(--u)*7)] bg-white/12 font-semibold">audit-report.pdf</span>
            </span>
          </m.span>
        </span>
        <m.span variants={IN} custom={2.9} className="flex items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*16)] bg-disputed-room px-[calc(var(--u)*14)] py-[calc(var(--u)*12)]">
          <span className="grid place-items-center size-[calc(var(--u)*34)] shrink-0 rounded-full bg-disputed text-white">{LOCK}</span>
          <span className="grid gap-[calc(var(--u)*2)] min-w-0">
            <span className="lp-sm font-semibold text-disputed-deep">£6,500 is frozen</span>
            <span className="lp-xs text-ink-2">A person from Pantara reads both sides before it moves.</span>
          </span>
          <span aria-hidden className="lp-live ml-auto size-[calc(var(--u)*9)] shrink-0 rounded-full bg-disputed" />
        </m.span>
      </span>
    </m.span>
  );
}

const CARDS = [
  { tag: "The record", title: "Nobody writes their own record.", line: "Every line on it is a job the other side ticked. That is what the Trust Score is made from.", draw: <Dial />, tint: "var(--color-verified)" },
  { tag: "Held money", title: "The money waits until it is done.", line: "Paid into a hold when the job is taken, released only when both sides tick it done.", draw: <Vault />, tint: "var(--color-brand)" },
  { tag: "Fair prices", title: "Prices from work that really settled.", line: "Each field's typical price comes from finished jobs. Too few of them, and Pantara shows no price rather than a guess.", draw: <Prices />, tint: "var(--color-d-fe)" },
  { tag: "Disputes", title: "A person decides a disagreement.", line: "If the two sides disagree, the money freezes and a person reads both sides before it moves.", draw: <Dispute />, tint: "var(--color-disputed)" },
];

// a card is stacked only where it fits the window; on a phone it is taller than the screen, so they stand in a column (the user,
// 2026-12-01: "not fully responsive in mobile")
const WIDE = "(min-width: 768px)";
const watchWide = (then: () => void) => { const q = matchMedia(WIDE); q.addEventListener("change", then); return () => q.removeEventListener("change", then); };
const useWide = () => useSyncExternalStore(watchWide, () => matchMedia(WIDE).matches, () => true);

function StackCard({ i, n, progress, still, children }: { i: number; n: number; progress: MotionValue<number>; still: boolean; children: React.ReactNode }) {
  const from = i / n;
  const scale = useTransform(progress, [from, 1], [1, 1 - (n - 1 - i) * 0.055]);
  const rotateX = useTransform(progress, [from, 1], [0, (n - 1 - i) * 5]);
  const shade = useTransform(progress, [from, 1], [0, (n - 1 - i) * 0.08]);
  return (
    <div className={still ? "" : "sticky"} style={still ? undefined : { top: `calc(var(--u) * ${96 + i * 24})` }}>
      <m.div className="relative [transform-style:preserve-3d] origin-top" style={still ? undefined : { scale, rotateX, transformPerspective: 1400 }}>
        {children}
        {!still && <m.span aria-hidden className="absolute inset-0 rounded-[calc(var(--u)*36)] bg-ink pointer-events-none" style={{ opacity: shade }} />}
      </m.div>
    </div>
  );
}

export function Trust() {
  const ref = useRef<HTMLDivElement>(null);
  const wide = useWide();
  const still = !!useReducedMotion() || !wide; // standing in a column: no stacking, each drawing still plays as its card comes up
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <section id="trust" aria-labelledby="lp-trust-h" className="grid gap-[calc(var(--u)*64)]">
      <div className="grid gap-[calc(var(--u)*20)] justify-items-start">
        <Eyebrow>Trust, built in</Eyebrow>
        <Fill id="lp-trust-h" lines={["Four things Pantara", "will not let slide."]} className="lp-display lp-d2" />
      </div>
      <div ref={ref} className={`lp-fit grid ${still ? "gap-[calc(var(--u)*20)]" : "gap-[18vh]"}`}>
        {CARDS.map((c, i) => (
          <StackCard key={c.tag} i={i} n={CARDS.length} progress={scrollYProgress} still={still}>
            <article className="lp-stack grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[calc(var(--u)*28)] md:gap-[calc(var(--u)*40)] items-center md:min-h-[min(calc(var(--u)*560),72svh)] rounded-[calc(var(--u)*28)] md:rounded-[calc(var(--u)*36)] bg-surface p-[calc(var(--u)*22)] md:p-[calc(var(--u)*64)]">
              <div className="grid gap-[calc(var(--u)*20)] content-center">
                <span className="lp-sm inline-flex items-center gap-[calc(var(--u)*9)] font-semibold text-ink-2"><span aria-hidden className="size-[calc(var(--u)*11)] rounded-[calc(var(--u)*3)]" style={{ background: c.tint }} />{c.tag}</span>
                <h3 className="lp-display lp-d3 max-w-[14ch]">{c.title}</h3>
                <p className="lp-lead text-ink-2 max-w-[40ch]">{c.line}</p>
              </div>
              <div className="grid place-items-center">{c.draw}</div>
            </article>
          </StackCard>
        ))}
      </div>
    </section>
  );
}
